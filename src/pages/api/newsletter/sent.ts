import type { APIRoute } from "astro";
import {
	apiError,
	bearerMatches,
	checkSameOrigin,
	isNewsletterReviewer,
	privateJson,
} from "../../../lib/newsletter/access";
import { getNewsletterApiToken } from "../../../lib/newsletter/config";
import { newsletterErrorResponse, syncExportsSafe } from "../../../lib/newsletter/generate";
import { markNewsletterSent } from "../../../lib/newsletter/store";

export const prerender = false;

export const POST: APIRoute = async ({ request, url, locals }) => {
	const tokenAuthorized = bearerMatches(request, getNewsletterApiToken());
	const reviewerAuthorized = isNewsletterReviewer(locals.user);
	if (!tokenAuthorized && !reviewerAuthorized) {
		if (locals.user) return apiError(403, "No tienes permiso para realizar esta acción.");
		return apiError(401, "No autorizado");
	}
	if (!checkSameOrigin(request, url, locals.emdash?.config?.siteUrl)) return apiError(403, "Origen no permitido.");

	let body: Record<string, unknown>;
	try {
		const parsed: unknown = await request.json();
		if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
			return apiError(400, "Cuerpo de la solicitud inválido.", { code: "invalid_input" });
		}
		body = parsed as Record<string, unknown>;
	} catch {
		return apiError(400, "Cuerpo de la solicitud inválido.", { code: "invalid_input" });
	}
	if (typeof body.id !== "string" || body.id.trim().length === 0) {
		return apiError(400, "Identificador de boletín inválido.", { code: "invalid_input" });
	}
	const id = body.id.trim();

	const actor = tokenAuthorized
		? "newsletter-system"
		: locals.user?.email || locals.user?.id || "revisor";

	try {
		const newsletter = await markNewsletterSent(id, actor);
		const exportResult = await syncExportsSafe();
		return privateJson({ ok: true, newsletter, export: exportResult });
	} catch (error) {
		return newsletterErrorResponse(error, "Error interno al marcar el boletín como enviado.");
	}
};
