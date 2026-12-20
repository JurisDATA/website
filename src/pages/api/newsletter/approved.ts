import type { APIRoute } from "astro";
import {
	apiError,
	bearerMatches,
	isNewsletterReviewer,
	privateJson,
} from "../../../lib/newsletter/access";
import { getNewsletterApiToken } from "../../../lib/newsletter/config";
import { buildAcumbamailPayload } from "../../../lib/newsletter/email";
import {
	getHighlightsByIds,
	getLatestApprovedOrSent,
	getNewsletterById,
} from "../../../lib/newsletter/store";

export const prerender = false;

export const GET: APIRoute = async ({ request, url, locals }) => {
	const authorized =
		bearerMatches(request, getNewsletterApiToken()) || isNewsletterReviewer(locals.user);
	if (!authorized) return apiError(401, "No autorizado");

	const requestedId = url.searchParams.get("id")?.trim() || null;
	try {
		let newsletter = null;
		if (requestedId) {
			const found = await getNewsletterById(requestedId);
			if (!found || found.status === "draft") {
				return apiError(404, "Boletín no encontrado.");
			}
			newsletter = found;
		} else {
			newsletter = await getLatestApprovedOrSent();
			if (!newsletter) return apiError(404, "No hay boletines aprobados.");
		}

		const highlights = await getHighlightsByIds(newsletter.highlightIds);
		const sources = highlights.map((item) => ({
			briefDate: item.briefDate,
			newsTitle: item.newsTitle,
			newsDate: item.newsDate,
			source: item.source,
			url: item.url,
			highlightedText: item.highlightedText,
			sectionLabel: item.sectionLabel,
		}));
		return privateJson({
			ok: true,
			newsletter: {
				id: newsletter.id,
				newsletterDate: newsletter.newsletterDate,
				week: newsletter.week,
				status: newsletter.status,
				pildoras: newsletter.pildoras,
				approvedBy: newsletter.approvedBy,
				approvedAt: newsletter.approvedAt,
				sentAt: newsletter.sentAt,
				briefDates: newsletter.briefDates,
				sources,
				highlights,
				acumbamail: buildAcumbamailPayload(newsletter),
			},
		});
	} catch (error) {
		console.error("[newsletter] Error interno al consultar el boletín.", error);
		return apiError(500, "Error interno al consultar el boletín.");
	}
};
