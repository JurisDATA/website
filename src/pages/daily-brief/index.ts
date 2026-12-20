import type { APIRoute } from "astro";
import { canViewDailyBrief, dailyBriefDeniedResponse, dailyBriefHtmlResponse } from "../../lib/daily-brief-access";
import { DAILY_BRIEF_DATES, getLatestDailyBriefArtifact } from "../../lib/daily-brief-artifacts";
import { renderDailyBriefHtml } from "../../lib/daily-brief-render";

export const prerender = false;

/**
 * Latest daily brief inside the rolling 3-day window (today preferred, then
 * the newest available artifact of the previous two days; Europe/Berlin).
 * Private: only the three allowlisted EmDash users. Anyone else (anonymous
 * or another logged-in account) receives a 404.
 */
export const GET: APIRoute = ({ locals }) => {
	if (!canViewDailyBrief(locals.user)) {
		return dailyBriefDeniedResponse();
	}
	const now = new Date();
	const artifact = getLatestDailyBriefArtifact(now);
	if (!artifact) {
		return dailyBriefDeniedResponse();
	}
	const html = renderDailyBriefHtml(artifact.html, {
		briefDate: artifact.date,
		availableDates: DAILY_BRIEF_DATES,
		now,
	});
	return dailyBriefHtmlResponse(html);
};
