/**
 * Access control for the internal JurisDATA daily brief (`/daily-brief`).
 *
 * The page is private: only the three developer EmDash accounts listed here
 * can see it. Everyone else — anonymous visitors, other logged-in users,
 * search engines — gets a plain 404 and never sees the content.
 *
 * Keys are stable EmDash user IDs (ULIDs); values are the account emails, kept
 * so the allowlist can be audited from the EmDash admin (Admin → Users).
 */
export interface DailyBriefUser {
	id?: string | null;
	email?: string | null;
}

export const DAILY_BRIEF_ALLOWED_USERS: Readonly<Record<string, string>> = {
	"01KYVEFBF1SVGVMZGF7Y3NZB01": "mainibet@gmail.com",
	"01KYWF5EJ2ZH84G878AR0PSPQQ": "carodrg@gmail.com",
	"01KY486AMN3JX7R9RRM9P08F7J": "faramirezs@gmail.com",
};

/** True only for one of the three allowlisted developer accounts. */
export function canViewDailyBrief(user: DailyBriefUser | null | undefined): boolean {
	return typeof user?.id === "string" && Object.hasOwn(DAILY_BRIEF_ALLOWED_USERS, user.id);
}

const PRIVATE_HEADERS = {
	"Cache-Control": "private, no-store, max-age=0",
	"X-Robots-Tag": "noindex, nofollow, noarchive",
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "no-referrer",
} as const;

/** Same 404 for anonymous visitors and for logged-in users outside the allowlist. */
export function dailyBriefDeniedResponse(): Response {
	return new Response("Not Found", {
		status: 404,
		headers: {
			...PRIVATE_HEADERS,
			"Content-Type": "text/plain; charset=utf-8",
		},
	});
}

/** Private, non-cacheable HTML response for an allowlisted user. */
export function dailyBriefHtmlResponse(html: string): Response {
	return new Response(html, {
		status: 200,
		headers: {
			...PRIVATE_HEADERS,
			"Content-Type": "text/html; charset=utf-8",
			"Content-Security-Policy":
				"default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
		},
	});
}

/** Private, non-cacheable JSON response for an allowlisted Daily Brief user. */
export function dailyBriefPrivateJsonResponse(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			...PRIVATE_HEADERS,
			"Content-Type": "application/json; charset=utf-8",
		},
	});
}
