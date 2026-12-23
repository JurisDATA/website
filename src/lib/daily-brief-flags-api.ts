/**
 * Pure request handlers for the private Daily Brief Legal Wire checkbox API.
 * The Astro route stays thin so these handlers can be tested with Node's test
 * runner without booting an EmDash session.
 */
import {
	canViewDailyBrief,
	dailyBriefDeniedResponse,
	dailyBriefPrivateJsonResponse,
	type DailyBriefUser,
} from "./daily-brief-access.ts";
import type { DailyBriefFlagStore } from "./daily-brief-flags.server.ts";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sameOrigin(request: Request, url: URL): boolean {
	const origin = request.headers.get("origin");
	if (!origin) return true;
	try {
		const parsed = new URL(origin);
		return parsed.protocol === url.protocol && parsed.host === url.host;
	} catch {
		return false;
	}
}

export async function getDailyBriefFlagsResponse(options: {
	user: DailyBriefUser | null | undefined;
	url: URL;
	store: DailyBriefFlagStore;
}): Promise<Response> {
	const { user, url, store } = options;
	if (!canViewDailyBrief(user)) return dailyBriefDeniedResponse();
	const date = (url.searchParams.get("date") ?? "").trim();
	if (!DATE_RE.test(date)) {
		return dailyBriefPrivateJsonResponse({ error: "invalid_date" }, 400);
	}
	try {
		const flags = await store.getFlags(date);
		return dailyBriefPrivateJsonResponse({ date, flags });
	} catch {
		return dailyBriefPrivateJsonResponse({ error: "flags_unavailable" }, 500);
	}
}

export async function updateDailyBriefFlagResponse(options: {
	user: DailyBriefUser | null | undefined;
	url: URL;
	request: Request;
	store: DailyBriefFlagStore;
}): Promise<Response> {
	const { user, url, request, store } = options;
	if (!canViewDailyBrief(user)) return dailyBriefDeniedResponse();
	if (!sameOrigin(request, url)) {
		return dailyBriefPrivateJsonResponse({ error: "forbidden" }, 403);
	}
	const contentType = request.headers.get("content-type") ?? "";
	if (!contentType.toLowerCase().startsWith("application/json")) {
		return dailyBriefPrivateJsonResponse({ error: "unsupported_media_type" }, 415);
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return dailyBriefPrivateJsonResponse({ error: "invalid_json" }, 400);
	}
	if (!isRecord(body)) {
		return dailyBriefPrivateJsonResponse({ error: "invalid_body" }, 400);
	}
	const date = typeof body.date === "string" ? body.date.trim() : "";
	const itemId = typeof body.itemId === "string" ? body.itemId.trim() : "";
	const enabled = body.enabled;
	if (
		!DATE_RE.test(date) ||
		!itemId ||
		itemId.length > 512 ||
		!itemId.startsWith(`${date}:`) ||
		typeof enabled !== "boolean"
	) {
		return dailyBriefPrivateJsonResponse({ error: "invalid_body" }, 400);
	}

	try {
		await store.setFlag(date, itemId, enabled);
		return dailyBriefPrivateJsonResponse({ ok: true, date, itemId, enabled });
	} catch {
		return dailyBriefPrivateJsonResponse({ error: "flags_unavailable" }, 500);
	}
}
