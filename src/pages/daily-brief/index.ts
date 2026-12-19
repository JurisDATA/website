import type { APIRoute } from "astro";
import { canViewDailyBrief, dailyBriefDeniedResponse, dailyBriefHtmlResponse } from "../../lib/daily-brief-access";
import { getDailyBriefArtifact } from "../../lib/daily-brief-artifacts";

export const prerender = false;

/**
 * Latest daily brief. Private: only the three allowlisted EmDash users.
 * Anyone else (anonymous or another logged-in account) receives a 404.
 */
export const GET: APIRoute = ({ locals }) => {
	if (!canViewDailyBrief(locals.user)) {
		return dailyBriefDeniedResponse();
	}
	const artifact = getDailyBriefArtifact();
	if (!artifact) {
		return dailyBriefDeniedResponse();
	}
	return dailyBriefHtmlResponse(artifact.html);
};
