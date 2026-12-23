import type { DailyBriefUser } from "./daily-brief-access";

/**
 * Typed, server-side access to Daily Brief JSON sources.
 *
 * This factory is pure so it can be tested without Astro. The companion
 * `daily-brief-source.server.ts` module supplies build-time documents and the
 * real access guard.
 *
 * Public projections are default-include: every item's headline metadata is
 * public unless the item explicitly sets `visibility: "private"`. Public feed
 * items never include the source body, tags, or `where`; only an explicit
 * `publicSummary` is exposed as a summary.
 */

export const DAILY_BRIEF_SECTIONS = [
	"cyber",
	"reg",
	"ai",
	"models",
	"tips",
	"latam",
	"colombia",
] as const;

export type DailyBriefSection = (typeof DAILY_BRIEF_SECTIONS)[number];
export type DailyBriefLanguage = "es" | "en";
export type DailyBriefAudience = "public" | "private";
export type DailyBriefVisibility = "private" | "public";

/** Author-facing JSON shape. New metadata is optional and private by default. */
export interface DailyBriefSourceItem {
	title: string;
	date: string;
	tags: string[];
	body: string[];
	source: string;
	url: string;
	where?: string;
	visibility?: DailyBriefVisibility;
	publicSummary?: string;
}

export type DailyBriefSourceDocument = {
	idioma?: DailyBriefLanguage;
	generado?: string;
} & Partial<Record<DailyBriefSection, DailyBriefSourceItem[]>>;

export interface DailyBriefTickerItem {
	/** Stable source key for lists, not a DOM id. */
	id: string;
	briefDate: string;
	section: DailyBriefSection;
	title: string;
	date: string;
	source: string;
	url: string;
	language: DailyBriefLanguage;
}

export interface DailyBriefPublicFeedItem extends DailyBriefTickerItem {
	projection: "public";
	/** Present only when the author explicitly supplied `publicSummary`. */
	summary?: string;
}

export interface DailyBriefPrivateFeedItem extends DailyBriefTickerItem {
	projection: "private";
	summary: string;
	tags: string[];
	body: string[];
	where?: string;
	visibility: DailyBriefVisibility;
}

export type DailyBriefFeedItem = DailyBriefPublicFeedItem | DailyBriefPrivateFeedItem;

export interface DailyBriefFeed {
	briefDate: string;
	language: DailyBriefLanguage;
	generatedAt?: string;
	items: DailyBriefFeedItem[];
	/** Eligible items after section filtering and before `limit`. */
	totalItems: number;
}

export interface DailyBriefAccessQuery {
	/** Required so callers consciously choose the data projection. */
	audience: DailyBriefAudience;
	/** Checked by the source guard whenever `audience` is `private`. */
	user?: DailyBriefUser | null;
}

export interface DailyBriefQuery extends DailyBriefAccessQuery {
	/** Brief date in YYYY-MM-DD form. Defaults to the latest eligible brief. */
	date?: string;
	section?: DailyBriefSection;
	/** Positive integer, capped at 100. Ticker default: 10. Feed default: 50. */
	limit?: number;
}

export type DailyBriefSourceResult<T> =
	| { status: "ok"; data: T }
	| { status: "denied" }
	| { status: "not_found" };

export interface DailyBriefSource {
	listDates(query: DailyBriefAccessQuery): DailyBriefSourceResult<string[]>;
	getTicker(query: DailyBriefQuery): DailyBriefSourceResult<DailyBriefTickerItem[]>;
	getFeed(query: DailyBriefQuery): DailyBriefSourceResult<DailyBriefFeed>;
}

export interface DailyBriefSourceOptions {
	canViewPrivate: (user: DailyBriefUser | null | undefined) => boolean;
}

interface NormalizedItem {
	title: string;
	date: string;
	tags: string[];
	body: string[];
	source: string;
	url: string;
	where?: string;
	visibility: DailyBriefVisibility;
	publicSummary?: string;
}

interface PositionedItem {
	item: NormalizedItem;
	section: DailyBriefSection;
	order: number;
}

interface ParsedBrief {
	date: string;
	language: DailyBriefLanguage;
	generatedAt?: string;
	items: PositionedItem[];
}

interface ResolvedFeed {
	brief: ParsedBrief;
	entries: PositionedItem[];
	totalItems: number;
}

function fail(path: string, message: string): never {
	throw new Error(`[daily-brief-source] ${path}: ${message}`);
}

function asRecord(value: unknown, path: string): Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		return fail(path, "expected an object");
	}
	return value as Record<string, unknown>;
}

function requiredString(value: unknown, path: string): string {
	if (typeof value !== "string" || !value.trim()) {
		return fail(path, "expected a non-empty string");
	}
	return value.trim();
}

function stringArray(value: unknown, path: string): string[] {
	if (!Array.isArray(value)) {
		return fail(path, "expected an array of non-empty strings");
	}
	return value.map((entry, index) => requiredString(entry, `${path}[${index}]`));
}

function isDateOnly(value: unknown): value is string {
	if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
		return false;
	}
	const parsed = new Date(`${value}T00:00:00.000Z`);
	return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isSection(value: unknown): value is DailyBriefSection {
	return (DAILY_BRIEF_SECTIONS as readonly unknown[]).includes(value);
}

function normalizeHttpUrl(value: unknown, path: string): string {
	const candidate = requiredString(value, path);
	let parsed: URL;
	try {
		parsed = new URL(candidate);
	} catch {
		return fail(path, "expected a valid HTTP(S) URL");
	}
	if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
		return fail(path, "expected a valid HTTP(S) URL");
	}
	if (parsed.username || parsed.password) {
		return fail(path, "expected a valid HTTP(S) URL without embedded credentials");
	}
	return parsed.toString();
}

function parseItem(value: unknown, path: string, section: DailyBriefSection): NormalizedItem {
	const record = asRecord(value, path);
	const title = requiredString(record.title, `${path}.title`);
	const date = requiredString(record.date, `${path}.date`);
	if (!isDateOnly(date)) {
		return fail(`${path}.date`, "expected a valid YYYY-MM-DD date");
	}
	const tags = stringArray(record.tags, `${path}.tags`);
	const body = stringArray(record.body, `${path}.body`);
	if (body.length === 0) {
		return fail(`${path}.body`, "expected at least one paragraph");
	}

	const source = requiredString(record.source, `${path}.source`);
	const url = normalizeHttpUrl(record.url, `${path}.url`);
	const where = record.where === undefined ? undefined : requiredString(record.where, `${path}.where`);
	if (section === "models" && !where) {
		return fail(`${path}.where`, "model items require `where`");
	}

	const visibility = record.visibility === undefined ? "public" : record.visibility;
	if (visibility !== "private" && visibility !== "public") {
		return fail(`${path}.visibility`, "expected `private` or `public`");
	}
	const publicSummary = record.publicSummary === undefined
		? undefined
		: requiredString(record.publicSummary, `${path}.publicSummary`);

	return {
		title,
		date,
		tags,
		body,
		source,
		url,
		...(where ? { where } : {}),
		visibility,
		...(publicSummary ? { publicSummary } : {}),
	};
}

function parseBrief(path: string, raw: string): ParsedBrief {
	const filenameMatch = /(?:^|\/)data-(\d{4}-\d{2}-\d{2})\.json$/.exec(path);
	if (!filenameMatch || !isDateOnly(filenameMatch[1])) {
		return fail(path, "filename must be `data-YYYY-MM-DD.json` with a valid date");
	}
	const briefDate = filenameMatch[1];

	let decoded: unknown;
	try {
		decoded = JSON.parse(raw);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		return fail(path, `invalid JSON: ${message}`);
	}
	const document = asRecord(decoded, path);
	const language = document.idioma === undefined ? "es" : document.idioma;
	if (language !== "es" && language !== "en") {
		return fail(`${path}.idioma`, "expected `es` or `en`");
	}

	let generatedAt: string | undefined;
	if (document.generado !== undefined) {
		generatedAt = requiredString(document.generado, `${path}.generado`);
		if (Number.isNaN(Date.parse(generatedAt))) {
			return fail(`${path}.generado`, "expected a parseable date/time");
		}
	}

	const items: PositionedItem[] = [];
	const seenUrls = new Set<string>();
	for (const section of DAILY_BRIEF_SECTIONS) {
		const rawItems = document[section] ?? [];
		if (!Array.isArray(rawItems)) {
			return fail(`${path}.${section}`, "expected an array");
		}
		for (const [index, rawItem] of rawItems.entries()) {
			const itemPath = `${path}.${section}[${index}]`;
			const item = parseItem(rawItem, itemPath, section);
			if (seenUrls.has(item.url)) {
				return fail(itemPath, `duplicate source URL: ${item.url}`);
			}
			seenUrls.add(item.url);
			items.push({ item, section, order: items.length });
		}
	}

	return {
		date: briefDate,
		language,
		...(generatedAt ? { generatedAt } : {}),
		items,
	};
}

function normalizeLimit(value: number | undefined, fallback: number): number {
	if (value === undefined) return fallback;
	if (!Number.isInteger(value) || value < 1) {
		throw new RangeError("[daily-brief-source] `limit` must be a positive integer");
	}
	return Math.min(value, 100);
}

export function createDailyBriefSource(
	rawFiles: Record<string, string>,
	options: DailyBriefSourceOptions,
): DailyBriefSource {
	if (typeof options.canViewPrivate !== "function") {
		throw new TypeError("[daily-brief-source] `canViewPrivate` is required");
	}

	const briefs = new Map<string, ParsedBrief>();
	for (const [path, raw] of Object.entries(rawFiles)) {
		const brief = parseBrief(path, raw);
		if (briefs.has(brief.date)) {
			throw new Error(`[daily-brief-source] duplicate brief date: ${brief.date}`);
		}
		briefs.set(brief.date, brief);
	}
	const dates = [...briefs.keys()].sort().reverse();

	function validateAudience(query: DailyBriefAccessQuery): void {
		if (query.audience !== "public" && query.audience !== "private") {
			throw new RangeError("[daily-brief-source] `audience` must be `public` or `private`");
		}
	}

	function isDenied(query: DailyBriefAccessQuery): boolean {
		return query.audience === "private" && !options.canViewPrivate(query.user);
	}

	function eligibleItems(brief: ParsedBrief, audience: DailyBriefAudience): PositionedItem[] {
		return audience === "public"
			? brief.items.filter(({ item }) => item.visibility === "public")
			: brief.items;
	}

	function selectBrief(query: DailyBriefQuery): DailyBriefSourceResult<ParsedBrief> {
		validateAudience(query);
		if (isDenied(query)) return { status: "denied" };

		if (query.date !== undefined) {
			if (!isDateOnly(query.date)) return { status: "not_found" };
			const brief = briefs.get(query.date);
			if (!brief) return { status: "not_found" };
			// Do not reveal dates with no approved public items.
			if (query.audience === "public" && eligibleItems(brief, "public").length === 0) {
				return { status: "not_found" };
			}
			return { status: "ok", data: brief };
		}

		if (query.audience === "private") {
			const latest = dates.length > 0 ? briefs.get(dates[0]) : undefined;
			return latest ? { status: "ok", data: latest } : { status: "not_found" };
		}

		for (const date of dates) {
			const brief = briefs.get(date);
			if (brief && eligibleItems(brief, "public").length > 0) {
				return { status: "ok", data: brief };
			}
		}
		return { status: "not_found" };
	}

	function resolveFeed(query: DailyBriefQuery, fallbackLimit: number): DailyBriefSourceResult<ResolvedFeed> {
		validateAudience(query);
		if (query.section !== undefined && !isSection(query.section)) {
			throw new RangeError("[daily-brief-source] unknown `section`");
		}
		const selected = selectBrief(query);
		if (selected.status !== "ok") return selected;

		const brief = selected.data;
		let entries = eligibleItems(brief, query.audience);
		if (query.section) {
			entries = entries.filter((entry) => entry.section === query.section);
		}
		entries = [...entries].sort((left, right) =>
			right.item.date.localeCompare(left.item.date) || left.order - right.order,
		);

		const totalItems = entries.length;
		const limit = normalizeLimit(query.limit, fallbackLimit);
		return {
			status: "ok",
			data: { brief, entries: entries.slice(0, limit), totalItems },
		};
	}

	function toTickerItem(brief: ParsedBrief, entry: PositionedItem): DailyBriefTickerItem {
		return {
			id: `${brief.date}:${entry.section}:${entry.item.url}`,
			briefDate: brief.date,
			section: entry.section,
			title: entry.item.title,
			date: entry.item.date,
			source: entry.item.source,
			url: entry.item.url,
			language: brief.language,
		};
	}

	return {
		listDates(query) {
			validateAudience(query);
			if (isDenied(query)) return { status: "denied" };
			if (query.audience === "private") return { status: "ok", data: [...dates] };
			return {
				status: "ok",
				data: dates.filter((date) => {
					const brief = briefs.get(date);
					return brief ? eligibleItems(brief, "public").length > 0 : false;
				}),
			};
		},

		getTicker(query) {
			const resolved = resolveFeed(query, 10);
			if (resolved.status !== "ok") return resolved;
			return {
				status: "ok",
				data: resolved.data.entries.map((entry) => toTickerItem(resolved.data.brief, entry)),
			};
		},

		getFeed(query) {
			const resolved = resolveFeed(query, 50);
			if (resolved.status !== "ok") return resolved;
			const { brief, entries, totalItems } = resolved.data;
			const items: DailyBriefFeedItem[] = entries.map((entry) => {
				const base = toTickerItem(brief, entry);
				if (query.audience === "public") {
					return {
						...base,
						projection: "public",
						...(entry.item.publicSummary ? { summary: entry.item.publicSummary } : {}),
					};
				}
				return {
					...base,
					projection: "private",
					summary: entry.item.body[0] ?? "",
					tags: [...entry.item.tags],
					body: [...entry.item.body],
					visibility: entry.item.visibility,
					...(entry.item.where ? { where: entry.item.where } : {}),
				};
			});
			return {
				status: "ok",
				data: {
					briefDate: brief.date,
					language: brief.language,
					...(brief.generatedAt ? { generatedAt: brief.generatedAt } : {}),
					items,
					totalItems,
				},
			};
		},
	};
}
