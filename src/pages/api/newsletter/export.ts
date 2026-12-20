import type { APIRoute } from "astro";
import {
	apiError,
	checkSameOrigin,
	isNewsletterReviewer,
	privateJson,
} from "../../../lib/newsletter/access";
import { syncExports } from "../../../lib/newsletter/export";

export const prerender = false;

export const POST: APIRoute = async ({ request, url, locals }) => {
	const user = locals.user;
	if (!user) return apiError(401, "No autorizado");
	if (!isNewsletterReviewer(user)) return apiError(403, "No tienes permiso para realizar esta acción.");
	if (!checkSameOrigin(request, url, locals.emdash?.config?.siteUrl)) return apiError(403, "Origen no permitido.");

	try {
		const result = await syncExports();
		return privateJson({ ok: result.ok, export: result });
	} catch (error) {
		console.error("[newsletter] Error interno al sincronizar la exportación.", error);
		return apiError(500, "No se pudo sincronizar la exportación.");
	}
};
