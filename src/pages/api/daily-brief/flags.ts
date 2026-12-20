import type { APIRoute } from "astro";
import {
	getDailyBriefFlagsResponse,
	updateDailyBriefFlagResponse,
} from "../../../lib/daily-brief-flags-api";
import { getDailyBriefFlagStore } from "../../../lib/daily-brief-flags.server";

export const prerender = false;

/**
 * Private Legal Wire checkbox flags for the Daily Brief page.
 * Only allowlisted Daily Brief users can read/write; everyone else gets the
 * same plain 404 used by /daily-brief.
 */
export const GET: APIRoute = ({ locals, url }) => {
	return getDailyBriefFlagsResponse({
		user: locals.user,
		url,
		store: getDailyBriefFlagStore(),
	});
};

export const POST: APIRoute = ({ locals, request, url }) => {
	return updateDailyBriefFlagResponse({
		user: locals.user,
		url,
		request,
		store: getDailyBriefFlagStore(),
	});
};
