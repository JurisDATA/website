/**
 * Server-only Acumbamail newsletter configuration.
 *
 * Secrets (ACUMBAMAIL_AUTH_TOKEN) must never be emitted to HTML, JSON, client
 * bundles, or logs. Use ACUMBAMAIL_API_BASE_URL only to point at a test stub.
 */

export const ACUMBAMAIL_DEFAULT_LIST_ID = "1724702";
export const ACUMBAMAIL_DEFAULT_API_BASE_URL = "https://acumbamail.com/api/1/";
export const ACUMBAMAIL_DEFAULT_TIMEOUT_MS = 8000;

export interface NewsletterConfig {
	authToken: string | null;
	listId: string | null;
	apiBaseUrl: string | null;
	configured: boolean;
}

export type NewsletterEnv = Record<string, string | undefined>;

function parseApiBaseUrl(value: string | undefined): string | null {
	const raw = value?.trim();
	if (!raw) return ACUMBAMAIL_DEFAULT_API_BASE_URL;
	try {
		const url = new URL(raw);
		if (url.protocol !== "http:" && url.protocol !== "https:") return null;
		if (url.username || url.password) return null;
		// The endpoint is appended to the path; query/fragment would corrupt it.
		if (url.search || url.hash) return null;
		return raw;
	} catch {
		return null;
	}
}

export function parseNewsletterConfig(env: NewsletterEnv = {}): NewsletterConfig {
	const tokenValue = env.ACUMBAMAIL_AUTH_TOKEN?.trim() ?? "";
	const authToken = tokenValue ? tokenValue : null;

	const rawListId = env.ACUMBAMAIL_LIST_ID?.trim();
	const listId =
		rawListId === undefined || rawListId === ""
			? ACUMBAMAIL_DEFAULT_LIST_ID
			: /^\d+$/.test(rawListId)
				? rawListId
				: null;

	const apiBaseUrl = parseApiBaseUrl(env.ACUMBAMAIL_API_BASE_URL);

	return {
		authToken,
		listId,
		apiBaseUrl,
		configured: Boolean(authToken && listId && apiBaseUrl),
	};
}

/** Read server env at request time. Kept out of client bundles by convention. */
export function getNewsletterConfig(): NewsletterConfig {
	const proc = (globalThis as { process?: { env?: NewsletterEnv } }).process;
	return parseNewsletterConfig(proc?.env ?? {});
}

/** Build the addSubscriber endpoint URL from the configured API base. */
export function buildAddSubscriberUrl(apiBaseUrl: string): string {
	const trimmed = apiBaseUrl.trim();
	const base = trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
	return `${base}addSubscriber/`;
}
