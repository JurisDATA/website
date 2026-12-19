import type { APIRoute } from "astro";
import { canViewDailyBrief, dailyBriefDeniedResponse, dailyBriefHtmlResponse } from "../../lib/daily-brief-access";
import { getDailyBriefArtifact } from "../../lib/daily-brief-artifacts";

export const prerender = false;

/**
 * Daily brief for a specific date: /daily-brief/YYYY-MM-DD.
 * Private: only the three allowlisted EmDash users; 404 for everyone else.
 */
export const GET: APIRoute = ({ locals, params }) => {
	if (!canViewDailyBrief(locals.user)) {
		return dailyBriefDeniedResponse();
	}
	const date = params.date ?? "";
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
		return dailyBriefDeniedResponse();
	}
	const artifact = getDailyBriefArtifact(date);
	if (!artifact) {
		return dailyBriefDeniedResponse();
	}
	return dailyBriefHtmlResponse(artifact.html);
};
