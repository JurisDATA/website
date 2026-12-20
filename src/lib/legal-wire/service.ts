/**
 * Process-memory cache and adapter orchestration for Legal Wire.
 * Server-only. No database, CMS writes, or external cache.
 */
import {
	DEFAULT_SCANNER_TIMEOUT_MS,
	fetchScannerPayload,
	type ScannerFetch,
} from "./adapter.ts";
import { getLegalWireConfig } from "./config.ts";
import { normalizeLegalWirePayload, toPublicLegalWireItem } from "./normalize.ts";
import type { LegalWireConfig, LegalWireItem, LegalWirePublicSnapshot } from "./types.ts";

export interface LegalWireServiceOptions {
	config: LegalWireConfig;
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
		const scannerUrl = config.scannerUrl;
		if (!scannerUrl) {
			return { items: [], lastSuccessfulAt: null, lastAttemptFailed: true };
		}
		try {
			const payload = await fetchScannerPayload(
				scannerUrl,
				config.scannerToken,
				fetchImpl,
				requestTimeoutMs,
			);
			const items = normalizeLegalWirePayload(payload);
			const completedAt = now();
			cachedItems = items;
			lastSuccessfulAtMs = completedAt;
			lastAttemptFailed = false;
			lastAttemptAtMs = completedAt;
		} catch {
			// Keep the last good items/timestamp; only flip failure metadata.
			lastAttemptFailed = true;
			lastAttemptAtMs = now();
		}
		return getCurrentSnapshot();
	}

	async function getSnapshot(): Promise<LegalWirePublicSnapshot> {
		if (!config.scannerUrl) {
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

let defaultService: LegalWireService | null = null;

/** Shared process-memory service backed by server env config. */
export function getLegalWireSnapshot(): Promise<LegalWirePublicSnapshot> {
	if (!defaultService) {
		defaultService = createLegalWireService({ config: getLegalWireConfig() });
	}
	return defaultService.getSnapshot();
}
