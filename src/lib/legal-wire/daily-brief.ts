/**
 * Pure mapping between the server-side Daily Brief source API and Legal Wire.
 *
 * Only the public projection is consumed: items must be explicitly marked
 * `visibility: "public"` in Daily Brief JSON, and only approved headline
 * metadata + optional `publicSummary` are projected. Full `body`, `tags`, and
 * `where` values never enter Legal Wire snapshots.
 *
 * Daily Brief is not real-time. Its `generatedAt` (falling back to the brief
 * date at UTC midnight) becomes Legal Wire's freshness timestamp so old items
 * are reported as Delayed rather than Live merely because data exists.
 */
import type {
	DailyBriefFeed,
	DailyBriefSource,
	DailyBriefSourceResult,
} from "../daily-brief-source.ts";
import { MAX_LEGAL_WIRE_ITEMS, normalizeLegalWirePayload } from "./normalize.ts";
import type {
	LegalWireItem,
	LegalWireSourceReadResult,
	LegalWireSourceReader,
} from "./types.ts";

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Convert Daily Brief public feed items into normalized Legal Wire items. */
export function mapDailyBriefFeedToLegalWire(
	feed: DailyBriefFeed,
	limit: number = MAX_LEGAL_WIRE_ITEMS,
): LegalWireItem[] {
	const candidates: Array<Record<string, unknown>> = [];
	for (const item of feed.items) {
		// Defensive: only the explicit public projection may reach Legal Wire.
		if (item.projection !== "public") continue;
		const candidate: Record<string, unknown> = {
			id: item.id,
			title: item.title,
			url: item.url,
			// Daily Brief item dates are YYYY-MM-DD; use deterministic UTC midnight.
			publishedAt: DATE_ONLY_RE.test(item.date) ? `${item.date}T00:00:00.000Z` : item.date,
			source: item.source,
		};
		if (typeof item.summary === "string" && item.summary.trim()) {
			candidate.summary = item.summary;
		}
		candidates.push(candidate);
	}
	// Reuse the Legal Wire whitelist/sort/dedupe/plain-text normalizer.
	return normalizeLegalWirePayload({ items: candidates }, { limit });
}

/** Freshness timestamp for a Daily Brief snapshot; never the refresh wall clock. */
export function dailyBriefFreshnessMs(
	feed: Pick<DailyBriefFeed, "generatedAt" | "briefDate">,
): number | null {
	if (feed.generatedAt) {
		const generatedMs = Date.parse(feed.generatedAt);
		if (Number.isFinite(generatedMs)) return generatedMs;
	}
	if (feed.briefDate && DATE_ONLY_RE.test(feed.briefDate)) {
		const briefDateMs = Date.parse(`${feed.briefDate}T00:00:00.000Z`);
		if (Number.isFinite(briefDateMs)) return briefDateMs;
	}
	return null;
}

/** Map a Daily Brief source result into a Legal Wire source refresh result. */
export function mapDailyBriefSourceResult(
	result: DailyBriefSourceResult<DailyBriefFeed>,
	limit: number = MAX_LEGAL_WIRE_ITEMS,
): LegalWireSourceReadResult {
	if (result.status === "not_found") {
		return { ok: true, items: [], freshnessAtMs: null };
	}
	if (result.status === "denied") {
		return { ok: false };
	}
	const items = mapDailyBriefFeedToLegalWire(result.data, limit);
	if (items.length === 0) {
		return { ok: true, items: [], freshnessAtMs: null };
	}
	return {
		ok: true,
		items,
		freshnessAtMs: dailyBriefFreshnessMs(result.data),
	};
}

export interface DailyBriefLegalWireReaderOptions {
	limit?: number;
	/** Optional filter (for example checkbox flag overrides) applied before mapping. */
	filterFeed?: (feed: DailyBriefFeed) => DailyBriefFeed | Promise<DailyBriefFeed>;
}

/** Server-only reader wired to the bundled Daily Brief public projection. */
export function createDailyBriefLegalWireReader(
	source: Pick<DailyBriefSource, "getFeed">,
	options: DailyBriefLegalWireReaderOptions = {},
): LegalWireSourceReader {
	const requestedLimit =
		typeof options.limit === "number" && Number.isInteger(options.limit) && options.limit > 0
			? options.limit
			: MAX_LEGAL_WIRE_ITEMS;
	const limit = Math.min(requestedLimit, MAX_LEGAL_WIRE_ITEMS);
	return async () => {
		try {
			const result = source.getFeed({ audience: "public", limit });
			if (result.status !== "ok") return mapDailyBriefSourceResult(result, limit);
			const feed = options.filterFeed ? await options.filterFeed(result.data) : result.data;
			return mapDailyBriefSourceResult({ status: "ok", data: feed }, limit);
		} catch {
			// Never surface raw Daily Brief data/errors through Legal Wire.
			return { ok: false };
		}
	};
}
