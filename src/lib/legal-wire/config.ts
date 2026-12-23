/**
 * Server-read Legal Wire configuration with safe defaults.
 *
 * Only the public subset of this config may be passed to Astro components
 * and rendered into HTML. scannerUrl / scannerToken are server-only.
 */
import type { LegalWireConfig, LegalWireTickerPosition } from "./types.ts";

export const LEGAL_WIRE_DEFAULTS = {
	tickerPosition: "bottom" as LegalWireTickerPosition,
	previewCount: 5,
	refreshIntervalMs: 60000,
	minRefreshIntervalMs: 15000,
	freshnessThresholdMs: 180000,
} as const;

export type LegalWireEnv = Record<string, string | undefined>;

function parsePositiveInteger(value: string | undefined): number | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	if (!/^\d+$/.test(trimmed)) return null;
	const parsed = Number(trimmed);
	if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
	return parsed;
}

/** Valid http(s) URL. Public URLs must not contain embedded credentials. */
export function isValidHttpUrl(value: unknown, options: { allowCredentials?: boolean } = {}): value is string {
	if (typeof value !== "string") return false;
	const trimmed = value.trim();
	if (!trimmed) return false;
	try {
		const url = new URL(trimmed);
		if (url.protocol !== "http:" && url.protocol !== "https:") return false;
		if (!options.allowCredentials && (url.username || url.password)) return false;
		return true;
	} catch {
		return false;
	}
}

function parseHttpUrl(value: string | undefined, options: { allowCredentials?: boolean } = {}): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	return isValidHttpUrl(trimmed, options) ? trimmed : null;
}

function parseOptionalToken(value: string | undefined): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	return trimmed ? trimmed : null;
}

export function parseLegalWireConfig(env: LegalWireEnv = {}): LegalWireConfig {
	const rawPosition = env.LEGAL_WIRE_TICKER_POSITION?.trim().toLowerCase();
	const tickerPosition: LegalWireTickerPosition =
		rawPosition === "top" || rawPosition === "bottom"
			? rawPosition
			: LEGAL_WIRE_DEFAULTS.tickerPosition;

	const parsedPreviewCount = parsePositiveInteger(env.LEGAL_WIRE_PREVIEW_COUNT);
	const previewCount = parsedPreviewCount ?? LEGAL_WIRE_DEFAULTS.previewCount;

	const parsedRefreshInterval = parsePositiveInteger(env.LEGAL_WIRE_REFRESH_INTERVAL_MS);
	const refreshIntervalMs = Math.max(
		LEGAL_WIRE_DEFAULTS.minRefreshIntervalMs,
		parsedRefreshInterval ?? LEGAL_WIRE_DEFAULTS.refreshIntervalMs,
	);

	const parsedFreshness = parsePositiveInteger(env.LEGAL_WIRE_FRESHNESS_THRESHOLD_MS);
	const freshnessThresholdMs = parsedFreshness ?? LEGAL_WIRE_DEFAULTS.freshnessThresholdMs;

	// Scanner URLs are optional server-only overrides; when unset, the server
	// reads approved public Daily Brief items instead. Never emit or log them.
	const scannerUrl = parseHttpUrl(env.LEGAL_WIRE_SCANNER_URL, { allowCredentials: true });
	const scannerToken = parseOptionalToken(env.LEGAL_WIRE_SCANNER_TOKEN);

	// The issue names both LEGAL_WIRE_NEWSLETTER_URL (config table) and
	// NEWSLETTER_SIGNUP_URL (CTA requirement); accept either, preferring the former.
	const newsletterUrl =
		parseHttpUrl(env.LEGAL_WIRE_NEWSLETTER_URL) ?? parseHttpUrl(env.NEWSLETTER_SIGNUP_URL);

	return {
		tickerPosition,
		previewCount,
		refreshIntervalMs,
		freshnessThresholdMs,
		scannerUrl,
		scannerToken,
		newsletterUrl,
		source: scannerUrl ? "scanner" : "daily-brief",
		scannerConfigured: Boolean(scannerUrl),
		newsletterConfigured: Boolean(newsletterUrl),
	};
}

/** Read server env at request time. Kept out of browser bundles by convention. */
export function getLegalWireConfig(): LegalWireConfig {
	const proc = (globalThis as { process?: { env?: LegalWireEnv } }).process;
	return parseLegalWireConfig(proc?.env ?? {});
}

/** Safe public projection for components. Never includes scanner URL/token. */
export function toPublicLegalWireConfig(config: LegalWireConfig) {
	return {
		tickerPosition: config.tickerPosition,
		previewCount: config.previewCount,
		refreshIntervalMs: config.refreshIntervalMs,
		freshnessThresholdMs: config.freshnessThresholdMs,
		newsletterUrl: config.newsletterUrl,
		newsletterConfigured: config.newsletterConfigured,
		source: config.source,
		scannerConfigured: config.scannerConfigured,
	};
}
