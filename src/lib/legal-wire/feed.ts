/**
 * Pure helpers for the /legal-wire feed layout and timestamps.
 * The CTA always sits immediately after the preview, in normal document flow.
 */
import type { LegalWireItem } from "./types.ts";

export const DEFAULT_FEED_PREVIEW_COUNT = 5;

export interface LegalWireSplit {
	preview: LegalWireItem[];
	remaining: LegalWireItem[];
}

export function normalizePreviewCount(previewCount: number): number {
	return Number.isInteger(previewCount) && previewCount > 0
		? previewCount
		: DEFAULT_FEED_PREVIEW_COUNT;
}

/** Slice newest-first items into the initial preview and the remaining updates. */
export function splitLegalWireItems(
	items: readonly LegalWireItem[],
	previewCount: number,
): LegalWireSplit {
	const count = normalizePreviewCount(previewCount);
	return {
		preview: items.slice(0, count),
		remaining: items.slice(count),
	};
}

export type LegalWireFeedSection =
	| { kind: "preview"; items: LegalWireItem[] }
	| { kind: "cta" }
	| { kind: "remaining"; items: LegalWireItem[] };

/**
 * Ordered feed model: preview updates, then the inline newsletter CTA,
 * then any remaining public updates.
 */
export function buildLegalWireFeedSections(
	items: readonly LegalWireItem[],
	previewCount: number,
): LegalWireFeedSection[] {
	const { preview, remaining } = splitLegalWireItems(items, previewCount);
	const sections: LegalWireFeedSection[] = [{ kind: "preview", items: preview }, { kind: "cta" }];
	if (remaining.length > 0) sections.push({ kind: "remaining", items: remaining });
	return sections;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

function pad2(value: number): string {
	return String(value).padStart(2, "0");
}

/** Deterministic UTC formatting so SSR and client updates agree. */
export function formatLegalWireTimestamp(iso: string | null | undefined): string {
	if (!iso) return "";
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	const hours = date.getUTCHours();
	const minutes = date.getUTCMinutes();
	const seconds = date.getUTCSeconds();
	const datePart = `${DAY_NAMES[date.getUTCDay()]}, ${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
	// Date-only sources (for example approved Daily Brief items) land at UTC midnight.
	if (hours === 0 && minutes === 0 && seconds === 0) return datePart;
	return `${datePart} · ${pad2(hours)}:${pad2(minutes)} UTC`;
}
