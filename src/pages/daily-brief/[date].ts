import type { APIRoute } from "astro";
import { canViewDailyBrief, dailyBriefDeniedResponse, dailyBriefHtmlResponse } from "../../lib/daily-brief-access";
import { DAILY_BRIEF_DATES, getDailyBriefArtifact } from "../../lib/daily-brief-artifacts";
import { renderDailyBriefHtml } from "../../lib/daily-brief-render";
import { isIsoDate, isWithinBriefWindow } from "../../lib/newsletter/dates";

export const prerender = false;

/**
 * Daily brief for a specific date: /daily-brief/YYYY-MM-DD.
 * Private: only the three allowlisted EmDash users; dates outside the rolling
 * 3-day window (or missing artifacts) return the same plain 404 as everyone else.
 */
export const GET: APIRoute = ({ locals, params }) => {
	if (!canViewDailyBrief(locals.user)) {
		return dailyBriefDeniedResponse();
	}
	const date = params.date ?? "";
	const now = new Date();
	if (!isIsoDate(date) || !isWithinBriefWindow(date, now)) {
		return dailyBriefDeniedResponse();
	}
	const artifact = getDailyBriefArtifact(date);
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
