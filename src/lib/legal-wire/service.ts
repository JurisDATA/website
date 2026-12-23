/**
 * Process-memory cache and source orchestration for Legal Wire.
 * Server-only. No database, CMS writes, or external cache.
 */
import {
	DEFAULT_SCANNER_TIMEOUT_MS,
	fetchScannerPayload,
	type ScannerFetch,
} from "./adapter.ts";
import { normalizeLegalWirePayload, toPublicLegalWireItem } from "./normalize.ts";
import type {
	LegalWireConfig,
	LegalWireItem,
	LegalWirePublicSnapshot,
	LegalWireSourceReadResult,
	LegalWireSourceReader,
} from "./types.ts";

export interface LegalWireServiceOptions {
	config: LegalWireConfig;
	/** Source reader (e.g. Daily Brief public projection). Falls back to scanner config. */
	source?: LegalWireSourceReader;
	fetchImpl?: ScannerFetch;
	now?: () => number;
	requestTimeoutMs?: number;
}

export interface LegalWireService {
	getSnapshot: () => Promise<LegalWirePublicSnapshot>;
}

export function offlineLegalWireSnapshot(): LegalWirePublicSnapshot {
	return { items: [], lastSuccessfulAt: null, lastAttemptFailed: true };
}

/** Return only the exact public snapshot fields and item whitelist. */
export function toPublicLegalWireSnapshot(
	snapshot: LegalWirePublicSnapshot,
): LegalWirePublicSnapshot {
	return {
		items: (snapshot.items ?? []).map(toPublicLegalWireItem),
		lastSuccessfulAt:
			typeof snapshot.lastSuccessfulAt === "string" ? snapshot.lastSuccessfulAt : null,
		lastAttemptFailed: Boolean(snapshot.lastAttemptFailed),
	};
}

export function createLegalWireService(options: LegalWireServiceOptions): LegalWireService {
	const { config } = options;
	const now = options.now ?? (() => Date.now());
	const requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_SCANNER_TIMEOUT_MS;
	const fetchImpl: ScannerFetch =
		options.fetchImpl ?? (globalThis.fetch.bind(globalThis) as ScannerFetch);

	async function readScannerSource(): Promise<LegalWireSourceReadResult> {
		const scannerUrl = config.scannerUrl;
		if (!scannerUrl) return { ok: false };
		try {
			const payload = await fetchScannerPayload(
				scannerUrl,
				config.scannerToken,
				fetchImpl,
				requestTimeoutMs,
			);
			return {
				ok: true,
				items: normalizeLegalWirePayload(payload),
				freshnessAtMs: now(),
			};
		} catch {
			return { ok: false };
		}
	}

	const readSource: LegalWireSourceReader =
		options.source ?? (config.scannerUrl ? readScannerSource : async () => ({ ok: false }));
	const hasConfiguredSource = Boolean(options.source || config.scannerUrl);

	let cachedItems: LegalWireItem[] | null = null;
	let lastSuccessfulAtMs: number | null = null;
	let lastAttemptFailed = false;
	let lastAttemptAtMs: number | null = null;
	let inFlight: Promise<LegalWirePublicSnapshot> | null = null;

	function getCurrentSnapshot(): LegalWirePublicSnapshot {
		return {
			items: cachedItems ? cachedItems.map(toPublicLegalWireItem) : [],
			lastSuccessfulAt:
				lastSuccessfulAtMs === null ? null : new Date(lastSuccessfulAtMs).toISOString(),
			lastAttemptFailed,
		};
	}

	async function refresh(): Promise<LegalWirePublicSnapshot> {
		const result = await readSource();
		if (result.ok) {
			cachedItems = result.items;
			lastSuccessfulAtMs = result.freshnessAtMs;
			lastAttemptFailed = false;
		} else {
			// Keep the last good items/timestamp; only flip failure metadata.
			lastAttemptFailed = true;
		}
		lastAttemptAtMs = now();
		return getCurrentSnapshot();
	}

	async function getSnapshot(): Promise<LegalWirePublicSnapshot> {
		if (!hasConfiguredSource) {
			return { items: [], lastSuccessfulAt: null, lastAttemptFailed: true };
		}
		const currentNow = now();
		if (lastAttemptAtMs !== null && currentNow - lastAttemptAtMs < config.refreshIntervalMs) {
			return getCurrentSnapshot();
		}
		if (inFlight) return inFlight;

		const next = refresh().finally(() => {
			if (inFlight === next) inFlight = null;
		});
		inFlight = next;
		return next;
	}

	return { getSnapshot };
}
