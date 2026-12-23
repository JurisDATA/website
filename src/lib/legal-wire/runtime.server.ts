/**
 * Server-only Legal Wire runtime entrypoint.
 *
 * Default source: approved public items from the Daily Brief source API
 * (`dailyBriefSource.getFeed({ audience: "public" })`). An explicit valid
 * `LEGAL_WIRE_SCANNER_URL` switches to the optional external scanner adapter.
 * Never import this module from browser code.
 */
import { dailyBriefSource } from "../daily-brief-source.server.ts";
import { getDailyBriefFlagStore } from "../daily-brief-flags.server.ts";
import { getLegalWireConfig } from "./config.ts";
import { createDailyBriefLegalWireReader } from "./daily-brief.ts";
import { createLegalWireService } from "./service.ts";
import type { LegalWirePublicSnapshot } from "./types.ts";

let defaultService: ReturnType<typeof createLegalWireService> | null = null;

export function getLegalWireSnapshot(): Promise<LegalWirePublicSnapshot> {
	if (!defaultService) {
		const config = getLegalWireConfig();
		defaultService = config.scannerUrl
			? createLegalWireService({ config })
			: createLegalWireService({
					config,
					source: createDailyBriefLegalWireReader(dailyBriefSource, {
						filterFeed: async (feed) => {
							const flags = await getDailyBriefFlagStore().getFlags(feed.briefDate);
							const excluded = new Set(
								Object.entries(flags)
									.filter(([, enabled]) => !enabled)
									.map(([itemId]) => itemId),
							);
							if (excluded.size === 0) return feed;
							return {
								...feed,
								items: feed.items.filter((item) => !excluded.has(item.id)),
							};
						},
					}),
				});
	}
	return defaultService.getSnapshot();
}
