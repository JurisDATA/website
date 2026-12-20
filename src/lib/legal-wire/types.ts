/**
 * Public Legal Wire data shapes shared by server and client code.
 * These are the only fields that may leave the server.
 */

export type LegalWireTickerPosition = "top" | "bottom";

export type LegalWireStatus = "live" | "reconnecting" | "delayed" | "offline";

/** Default source is approved public Daily Brief items; an explicit scanner URL can override it. */
export type LegalWireSourceKind = "daily-brief" | "scanner";

export interface LegalWireItem {
	id: string;
	title: string;
	url: string;
	publishedAt: string;
	source: string;
	summary?: string;
}

export interface LegalWirePublicSnapshot {
	items: LegalWireItem[];
	lastSuccessfulAt: string | null;
	lastAttemptFailed: boolean;
}

/** Result of one server-side source refresh (Daily Brief or scanner). */
export type LegalWireSourceReadResult =
	| { ok: true; items: LegalWireItem[]; freshnessAtMs: number | null }
	| { ok: false };

export type LegalWireSourceReader = () => Promise<LegalWireSourceReadResult>;

export interface LegalWireConfig {
	tickerPosition: LegalWireTickerPosition;
	previewCount: number;
	refreshIntervalMs: number;
	freshnessThresholdMs: number;
	/** Server-only scanner base URL override; null when using Daily Brief public items. */
	scannerUrl: string | null;
	/** Server-only optional scanner token. Never send to the browser. */
	scannerToken: string | null;
	/** Public newsletter signup URL; null when unset or invalid. */
	newsletterUrl: string | null;
	source: LegalWireSourceKind;
	scannerConfigured: boolean;
	newsletterConfigured: boolean;
}

export type LegalWirePublicConfig = Pick<
	LegalWireConfig,
	| "tickerPosition"
	| "previewCount"
	| "refreshIntervalMs"
	| "freshnessThresholdMs"
	| "newsletterUrl"
	| "newsletterConfigured"
	| "source"
	| "scannerConfigured"
>;
