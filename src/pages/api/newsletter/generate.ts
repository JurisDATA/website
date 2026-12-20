import type { APIRoute } from "astro";
import {
	apiError,
	checkSameOrigin,
	isNewsletterReviewer,
	privateJson,
} from "../../../lib/newsletter/access";
import { isIsoDate } from "../../../lib/newsletter/dates";
import {
	createNewsletterFromHighlights,
	newsletterErrorResponse,
	regenerateDraft,
	syncExportsSafe,
} from "../../../lib/newsletter/generate";
import {
	getNewsletterById,
	getOpenDraft,
	getPendingHighlights,
	updateDraft,
} from "../../../lib/newsletter/store";

export const prerender = false;

export const POST: APIRoute = async ({ request, url, locals }) => {
	const user = locals.user;
	if (!user) return apiError(401, "No autorizado");
	if (!isNewsletterReviewer(user)) return apiError(403, "No tienes permiso para realizar esta acción.");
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

	const mode = body.mode === undefined ? "create" : body.mode;
	if (mode !== "create" && mode !== "regenerate" && mode !== "manual") {
		return apiError(400, "Modo de generación inválido.", { code: "invalid_input" });
	}

	let newsletterDate: string | undefined;
	if (body.newsletterDate !== undefined) {
		if (!isIsoDate(body.newsletterDate)) {
			return apiError(400, "La fecha del boletín no es válida (usa YYYY-MM-DD).", {
				code: "invalid_input",
			});
		}
		newsletterDate = body.newsletterDate;
	}

	let requestedId: string | undefined;
	if (body.newsletterId !== undefined) {
		if (typeof body.newsletterId !== "string" || body.newsletterId.trim().length === 0) {
			return apiError(400, "Identificador de boletín inválido.", { code: "invalid_input" });
		}
		requestedId = body.newsletterId.trim();
	}

	const actor = user.email || user.id || "revisor";

	try {
		if (mode === "regenerate") {
			const draft = requestedId ? await getNewsletterById(requestedId) : await getOpenDraft();
			if (!draft) {
				return apiError(404, "No hay ningún borrador abierto para regenerar.", {
					code: "not_found",
				});
			}
			if (draft.status !== "draft") {
				return apiError(409, "Solo se puede regenerar un borrador en estado borrador.", {
					code: "invalid_status",
				});
			}
			const regenerated = await regenerateDraft({ draft, actor });
			let newsletter = regenerated.newsletter;
			let exportResult = regenerated.exportResult;
			if (newsletterDate) {
				newsletter = await updateDraft(draft.id, { newsletterDate }, actor);
				exportResult = await syncExportsSafe();
			}
			return privateJson({ ok: true, newsletter, export: exportResult });
		}

		const openDraft = await getOpenDraft();
		if (openDraft) {
			return apiError(409, "Ya existe un borrador abierto. Edítalo o regenéralo.", {
				code: "draft_exists",
			});
		}
		const pending = await getPendingHighlights();
		if (pending.length === 0) {
			return apiError(400, "No hay resaltados pendientes para generar el boletín.", {
				code: "no_highlights",
			});
		}
		const { newsletter, exportResult } = await createNewsletterFromHighlights({
			highlights: pending,
			newsletterDate,
			actor,
			manual: mode === "manual",
		});
		return privateJson({ ok: true, newsletter, export: exportResult }, 201);
	} catch (error) {
		return newsletterErrorResponse(error, "Error interno al generar el boletín.");
	}
};
