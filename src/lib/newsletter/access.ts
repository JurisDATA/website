import { createHash, timingSafeEqual } from "node:crypto";
import {
	DAILY_BRIEF_ALLOWED_USERS,
	canViewDailyBrief,
	type DailyBriefUser,
} from "../daily-brief-access";
import { getReviewerEmails, getReviewerIds, normalizeEmail } from "./config";

export interface NewsletterUser {
	id?: string | null;
	email?: string | null;
}

/** Any of the allowlisted daily-brief readers can view the brief and highlight. */
export function isDailyBriefViewer(user: NewsletterUser | null | undefined): boolean {
	return canViewDailyBrief(user as DailyBriefUser | null | undefined);
}

/**
 * Only the configured reviewers (two team members by default) can edit,
 * generate, approve or mark newsletters as sent.
 */
export function isNewsletterReviewer(user: NewsletterUser | null | undefined): boolean {
	if (!user || typeof user.id !== "string" || user.id.length === 0) return false;
	if (getReviewerIds().includes(user.id)) return true;
	const email = user.email ? normalizeEmail(user.email) : "";
	if (email && getReviewerEmails().includes(email)) return true;
	const mapped = DAILY_BRIEF_ALLOWED_USERS[user.id];
	return Boolean(mapped && getReviewerEmails().includes(normalizeEmail(mapped)));
}

/** Emails of the configured reviewers, for display in the private UI. */
export function getReviewerDisplayList(): string[] {
	return getReviewerEmails();
}

export const PRIVATE_HEADERS: Record<string, string> = {
	"Cache-Control": "private, no-store, max-age=0",
	"X-Robots-Tag": "noindex, nofollow, noarchive",
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "no-referrer",
};

/** Private, non-cacheable JSON response. */
export function privateJson(
	data: unknown,
	status = 200,
	extraHeaders: Record<string, string> = {},
): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			...PRIVATE_HEADERS,
			"Content-Type": "application/json; charset=utf-8",
			...extraHeaders,
		},
	});
}

/** Standard JSON error in Spanish. */
export function apiError(status: number, error: string, extra: Record<string, unknown> = {}): Response {
	return privateJson({ ok: false, error, ...extra }, status);
}

/** Same plain 404 used by the private daily brief routes. */
export function newsletterDeniedResponse(): Response {
	return new Response("Not Found", {
		status: 404,
		headers: {
			...PRIVATE_HEADERS,
			"Content-Type": "text/plain; charset=utf-8",
		},
	});
}

function digest(value: string): Buffer {
	return createHash("sha256").update(value, "utf8").digest();
}

/** Constant-time bearer-token comparison. False when either side is empty. */
export function bearerMatches(request: Request, expected: string | null | undefined): boolean {
	if (!expected) return false;
	const header = request.headers.get("authorization") ?? "";
	const match = /^Bearer\s+(.+)$/i.exec(header.trim());
	if (!match?.[1]) return false;
	return timingSafeEqual(digest(match[1]), digest(expected));
}

function parseOrigin(value: string | null | undefined): string | null {
	if (!value) return null;
	try {
		const url = new URL(value.trim());
		return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
	} catch {
		return null;
	}
}

/**
 * CSRF defense for browser-initiated mutations: reject cross-site requests.
 * Same-origin fetches send Origin; non-browser clients without Origin are
 * allowed through (they still need a valid session or bearer token).
 *
 * Behind a TLS-terminating proxy Astro's request URL can be internal
 * (`http://localhost:4321`) while the browser origin is the public site, so
 * the EmDash configured origins (`config.siteUrl`, `EMDASH_SITE_URL`,
 * `SITE_URL`) are accepted too, matching EmDash's own browser-origin checks.
 */
export function checkSameOrigin(
	request: Request,
	requestUrl: URL,
	...configuredOrigins: Array<string | null | undefined>
): boolean {
	const allowed = new Set<string>([requestUrl.origin]);
	for (const candidate of [
		process.env.EMDASH_SITE_URL,
		process.env.SITE_URL,
		...configuredOrigins,
	]) {
		const parsed = parseOrigin(candidate);
		if (parsed) allowed.add(parsed);
	}

	const origin = request.headers.get("origin");
	if (origin && !allowed.has(parseOrigin(origin) ?? origin)) return false;
	const fetchSite = request.headers.get("sec-fetch-site");
	if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;
	const referer = request.headers.get("referer");
	if (!origin && referer && !allowed.has(parseOrigin(referer) ?? referer)) return false;
	return true;
}
