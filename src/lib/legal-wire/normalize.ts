/**
 * Pure normalization for Legal Wire scanner payloads.
 *
 * Output items contain only the public fields id, title, url, publishedAt,
 * source, and optional plain-text summary. Invalid entries are dropped,
 * duplicates by id are removed (newest occurrence wins), and results are
 * sorted newest-first before being capped.
 */
import { extractRawScannerItems, mapRawScannerItem } from "./adapter.ts";
import type { LegalWireItem } from "./types.ts";

export const MAX_LEGAL_WIRE_ITEMS = 100;

function collapseWhitespace(value: string): string {
	return value.replace(/\s+/g, " ").trim();
}

function toNonEmptyText(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const text = collapseWhitespace(value);
	return text ? text : null;
}

function toId(value: unknown): string | null {
	if (typeof value === "string") return toNonEmptyText(value);
	if (typeof value === "number" && Number.isFinite(value)) return String(value);
	return null;
}

function toValidHttpUrl(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	if (!trimmed) return null;
	try {
		const url = new URL(trimmed);
		if (url.protocol !== "http:" && url.protocol !== "https:") return null;
		if (url.username || url.password) return null;
		return trimmed;
	} catch {
		return null;
	}
}

function toIsoTimestamp(value: unknown): { iso: string; ms: number } | null {
	if (typeof value !== "string" && typeof value !== "number") return null;
	if (typeof value === "string" && !value.trim()) return null;
	if (typeof value === "number" && !Number.isFinite(value)) return null;
	const date = new Date(value);
	const ms = date.getTime();
	if (!Number.isFinite(ms)) return null;
	return { iso: date.toISOString(), ms };
}

/** Keep summaries plain text: strip markup, control characters, and extra whitespace. */
export function toPlainTextSummary(value: unknown): string | undefined {
	if (typeof value !== "string") return undefined;
	const text = value
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<style[\s\S]*?<\/style>/gi, " ")
		.replace(/<[^>]*>/g, " ")
		.replace(/[\u0000-\u001f\u007f]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	if (!text) return undefined;
	return text.length > 1000 ? `${text.slice(0, 1000).trimEnd()}…` : text;
}

interface NormalizedEntry {
	item: LegalWireItem;
	ms: number;
	index: number;
}

function normalizeEntry(raw: unknown, index: number): NormalizedEntry | null {
	const candidate = mapRawScannerItem(raw);
	if (!candidate) return null;

	const id = toId(candidate.id);
	const title = toNonEmptyText(candidate.title);
	const url = toValidHttpUrl(candidate.url);
	const published = toIsoTimestamp(candidate.publishedAt);
	const source = toNonEmptyText(candidate.source);

	if (!id || !title || !url || !published || !source) return null;

	const item: LegalWireItem = {
		id,
		title,
		url,
		publishedAt: published.iso,
		source,
	};
	const summary = toPlainTextSummary(candidate.summary);
	if (summary) item.summary = summary;

	return { item, ms: published.ms, index };
}

export function normalizeLegalWirePayload(
	payload: unknown,
	options: { limit?: number } = {},
): LegalWireItem[] {
	const rawItems = extractRawScannerItems(payload);
	const limit =
		typeof options.limit === "number" && Number.isInteger(options.limit) && options.limit > 0
			? options.limit
			: MAX_LEGAL_WIRE_ITEMS;

	const entries: NormalizedEntry[] = [];
	for (let i = 0; i < rawItems.length; i++) {
		const entry = normalizeEntry(rawItems[i], i);
		if (entry) entries.push(entry);
	}

	entries.sort((a, b) => b.ms - a.ms || a.index - b.index);

	const seen = new Set<string>();
	const items: LegalWireItem[] = [];
	for (const entry of entries) {
		if (seen.has(entry.item.id)) continue;
		seen.add(entry.item.id);
		items.push(entry.item);
		if (items.length >= limit) break;
	}
	return items;
}

/** Project a cached item onto the exact public field whitelist. */
export function toPublicLegalWireItem(item: LegalWireItem): LegalWireItem {
	const publicItem: LegalWireItem = {
		id: item.id,
		title: item.title,
		url: item.url,
		publishedAt: item.publishedAt,
		source: item.source,
	};
	if (typeof item.summary === "string" && item.summary.trim()) {
		publicItem.summary = item.summary;
	}
	return publicItem;
}
