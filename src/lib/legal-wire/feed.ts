/**
 * Pure helpers for the /legal-wire feed layout and timestamps.
 * The CTA always sits immediately after the preview, in normal document flow.
 */
import type { LegalWireItem } from "./types.ts";

export const DEFAULT_FEED_PREVIEW_COUNT = 5;
/** Ticker headlines always open the public Legal Wire feed, never external sources. */
export const LEGAL_WIRE_FEED_PATH = "/legal-wire";

export const NEWSLETTER_WALL_MIN_SCROLL_PX = 280;
export const NEWSLETTER_WALL_MAX_SCROLL_PX = 560;
export const NEWSLETTER_WALL_SCROLL_RATIO = 0.45;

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

/**
 * Human-readable freshness label for the feed timeline, e.g. "JUST NOW",
 * "12 MIN AGO", "2 HR AGO", "1 DAY AGO". It is derived from the item's
 * published timestamp (never the cache refresh clock) so stale items are not
 * presented as fresh. Older entries fall back to the deterministic UTC date.
 */
export function formatLegalWireRelativeTime(
	iso: string | null | undefined,
	nowMs: number,
): string {
	if (!iso || !Number.isFinite(nowMs)) return "";
	const publishedMs = Date.parse(iso);
	if (!Number.isFinite(publishedMs)) return "";
	const diffMs = Math.max(0, nowMs - publishedMs);
	const totalMinutes = Math.floor(diffMs / 60000);
	if (totalMinutes < 1) return "JUST NOW";
	if (totalMinutes < 60) return `${totalMinutes} MIN AGO`;
	const totalHours = Math.floor(totalMinutes / 60);
	if (totalHours < 24) return `${totalHours} HR AGO`;
	const totalDays = Math.floor(totalHours / 24);
	if (totalDays < 30) return totalDays === 1 ? "1 DAY AGO" : `${totalDays} DAYS AGO`;
	return formatLegalWireTimestamp(iso);
}

/** Scroll distance (px) after which the newsletter wall may open. */
export function newsletterWallScrollThreshold(viewportHeight: number): number {
	const height = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 0;
	return Math.min(
		NEWSLETTER_WALL_MAX_SCROLL_PX,
		Math.max(
			NEWSLETTER_WALL_MIN_SCROLL_PX,
			Math.round(height * NEWSLETTER_WALL_SCROLL_RATIO),
		),
	);
}

/** Pure trigger check for the newsletter scroll wall. */
export function shouldShowNewsletterWall(options: {
	scrollY: number;
	viewportHeight: number;
	dismissed: boolean;
}): boolean {
	if (options.dismissed) return false;
	const scrollY = Number.isFinite(options.scrollY) && options.scrollY > 0 ? options.scrollY : 0;
	return scrollY >= newsletterWallScrollThreshold(options.viewportHeight);
}
