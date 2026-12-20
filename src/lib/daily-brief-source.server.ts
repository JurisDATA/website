import { canViewDailyBrief } from "./daily-brief-access";
import { createDailyBriefSource } from "./daily-brief-source";

/**
 * Server-only Daily Brief source entrypoint.
 *
 * Import data methods only from Astro frontmatter or server APIRoutes. Never
 * import this module from browser code: the raw JSON documents are bundled at
 * build time and include private Daily Brief content.
 *
 * New and changed JSON files require a rebuild/redeploy, just like the existing
 * Daily Brief HTML artifacts. The production runtime does not read the repo
 * filesystem.
 */
const rawDocuments = import.meta.glob("/daily-brief/data-*.json", {
	eager: true,
	query: "?raw",
	import: "default",
}) as Record<string, string>;

export const dailyBriefSource = createDailyBriefSource(rawDocuments, {
	canViewPrivate: canViewDailyBrief,
});

export { DAILY_BRIEF_SECTIONS } from "./daily-brief-source";
export type {
	DailyBriefAccessQuery,
	DailyBriefAudience,
	DailyBriefFeed,
	DailyBriefFeedItem,
	DailyBriefLanguage,
	DailyBriefPrivateFeedItem,
	DailyBriefPublicFeedItem,
	DailyBriefQuery,
	DailyBriefSection,
	DailyBriefSource,
	DailyBriefSourceDocument,
	DailyBriefSourceItem,
	DailyBriefSourceResult,
	DailyBriefTickerItem,
	DailyBriefVisibility,
} from "./daily-brief-source";
