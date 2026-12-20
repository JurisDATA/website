/**
 * Build-time index of `daily-brief/data-YYYY-MM-DD.json` files.
 *
 * The production Docker runtime image only ships `dist/`, so the JSON files
 * are bundled by Vite at build time (same approach as daily-brief-artifacts).
 * These data files keep the full news items for the weekly newsletter even
 * after the public daily-brief window drops older days.
 */

export const BRIEF_SECTION_ORDER = [
	"cyber",
	"reg",
	"ai",
	"models",
	"tips",
	"latam",
	"colombia",
] as const;

export type BriefSectionKey = (typeof BRIEF_SECTION_ORDER)[number];

export const BRIEF_SECTION_LABELS_ES: Record<BriefSectionKey, string> = {
	cyber: "Ciberseguridad",
	reg: "Regulación Colombia/Latinoamérica",
	ai: "Inteligencia artificial",
	models: "Modelos nuevos",
	tips: "Trucos de uso",
	latam: "Latinoamérica",
	colombia: "Colombia",
};

export interface BriefItem {
	title: string;
	date: string;
	tags?: string[];
	body: string[];
	source: string;
	url: string;
	where?: string;
}

export interface BriefData {
	idioma?: string;
	generado?: string;
	cyber?: BriefItem[];
	reg?: BriefItem[];
	ai?: BriefItem[];
	models?: BriefItem[];
	tips?: BriefItem[];
	latam?: BriefItem[];
	colombia?: BriefItem[];
}

const rawBriefData = import.meta.glob("/daily-brief/data-*.json", {
	eager: true,
	import: "default",
}) as Record<string, BriefData>;

const DATE_IN_DATA_FILENAME = /data-(\d{4}-\d{2}-\d{2})\.json$/;

const briefDataByDate: Map<string, BriefData> = (() => {
	const map = new Map<string, BriefData>();
	for (const [filePath, data] of Object.entries(rawBriefData)) {
		const match = DATE_IN_DATA_FILENAME.exec(filePath);
		if (match?.[1] && data && typeof data === "object") map.set(match[1], data);
	}
	return map;
})();

/** All dates with bundled brief data, newest first. */
export function getAvailableBriefDates(): string[] {
	return [...briefDataByDate.keys()].sort().reverse();
}

export function getBriefData(briefDate: string): BriefData | null {
	return briefDataByDate.get(briefDate) ?? null;
}

export interface LocatedBriefItem {
	section: BriefSectionKey;
	sectionLabel: string;
	item: BriefItem;
}

/** Find a news item by its URL inside one day's brief data. */
export function findBriefItem(briefDate: string, url: string): LocatedBriefItem | null {
	const data = briefDataByDate.get(briefDate);
	if (!data) return null;
	for (const section of BRIEF_SECTION_ORDER) {
		const items = data[section] ?? [];
		const item = items.find((candidate) => candidate.url === url);
		if (item) {
			return {
				section,
				sectionLabel: BRIEF_SECTION_LABELS_ES[section],
				item,
			};
		}
	}
	return null;
}

function normalizeText(value: string): string {
	return value.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Validate that the highlighted fragment belongs to the news item and return
 * the paragraph (or title/where line) that contains it.
 */
export function locateHighlightContext(
	item: BriefItem,
	highlightedText: string,
): { context: string; matched: boolean } {
	const needle = normalizeText(highlightedText);
	if (needle.length === 0) return { context: "", matched: false };
	for (const paragraph of item.body) {
		if (normalizeText(paragraph).includes(needle)) return { context: paragraph, matched: true };
	}
	if (normalizeText(item.title).includes(needle)) return { context: item.title, matched: true };
	if (item.where && normalizeText(item.where).includes(needle)) {
		return { context: item.where, matched: true };
	}
	return { context: item.body[0] ?? item.title, matched: false };
}
