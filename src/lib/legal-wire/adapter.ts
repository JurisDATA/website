/**
 * Server-only scanner adapter.
 *
 * The external scanner contract is UNRESOLVED in the repository. Until the
 * owner supplies endpoint/schema/auth details, this adapter implements a
 * documented normalized contract:
 *
 *   GET <LEGAL_WIRE_SCANNER_URL>
 *   Accept: application/json
 *   Authorization: Bearer <LEGAL_WIRE_SCANNER_TOKEN>   (optional token)
 *
 *   Response JSON: an array of items, or { "items": [...] }, where each item
 *   uses the normalized keys id, title, url, publishedAt, source, summary?.
 *
 * When the real scanner contract is provided, only this file needs to change
 * (its raw response mapping in extractRawScannerItems / mapRawScannerItem,
 * and auth/request details in fetchScannerPayload). Never expose raw scanner
 * payloads, tokens, headers, or URL credentials outside the server.
 */

export const DEFAULT_SCANNER_TIMEOUT_MS = 5000;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Isolated raw-payload mapping: pull the documented public keys out of each
 * raw entry before validation/normalization. Extra scanner fields are dropped
 * here so they can never reach the cache or public API.
 */
export function mapRawScannerItem(raw: unknown): Record<string, unknown> | null {
	if (!isRecord(raw)) return null;
	return {
		id: raw.id,
		title: raw.title,
		url: raw.url,
		publishedAt: raw.publishedAt,
		source: raw.source,
		summary: raw.summary,
	};
}

/** Extract raw item candidates from the documented scanner payload envelope. */
export function extractRawScannerItems(payload: unknown): unknown[] {
	if (Array.isArray(payload)) return payload;
	if (isRecord(payload) && Array.isArray(payload.items)) return payload.items;
	return [];
}

/** Build request headers in one place so auth contract changes stay local. */
export function buildScannerRequestHeaders(token: string | null): Record<string, string> {
	const headers: Record<string, string> = { Accept: "application/json" };
	if (token) headers.Authorization = `Bearer ${token}`;
	return headers;
}

export type ScannerFetch = (
	input: string,
	init: {
		method: string;
		headers: Record<string, string>;
		signal: AbortSignal;
	},
) => Promise<Response>;

/**
 * Fetch scanner JSON server-side with a short timeout. All failures are
 * converted to a generic error (never carrying raw scanner bodies, headers,
 * URLs with credentials, or tokens) so callers cannot leak them.
 */
export async function fetchScannerPayload(
	scannerUrl: string,
	scannerToken: string | null,
	fetchImpl: ScannerFetch,
	timeoutMs: number = DEFAULT_SCANNER_TIMEOUT_MS,
): Promise<unknown> {
	const controller = new AbortController();
	let timer: ReturnType<typeof setTimeout> | undefined;

	const timeoutPromise = new Promise<never>((_, reject) => {
		timer = setTimeout(() => {
			controller.abort();
			reject(new Error("legal_wire_scanner_timeout"));
		}, timeoutMs);
	});

	try {
		const request = (async () => {
			const response = await fetchImpl(scannerUrl, {
				method: "GET",
				headers: buildScannerRequestHeaders(scannerToken),
				signal: controller.signal,
			});
			if (!response || !response.ok) {
				throw new Error("legal_wire_scanner_http_error");
			}
			return await response.json();
		})();
		return await Promise.race([request, timeoutPromise]);
	} catch {
		throw new Error("legal_wire_scanner_unavailable");
	} finally {
		if (timer !== undefined) clearTimeout(timer);
	}
}
