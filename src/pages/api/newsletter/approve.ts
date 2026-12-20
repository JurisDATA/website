import type { APIRoute } from "astro";
import {
	apiError,
	checkSameOrigin,
	isNewsletterReviewer,
	privateJson,
} from "../../../lib/newsletter/access";
import { newsletterErrorResponse, syncExportsSafe } from "../../../lib/newsletter/generate";
import {
	approveNewsletter,
	getHighlightsByIds,
	getNewsletterById,
	setNewsletterWebhookResult,
} from "../../../lib/newsletter/store";
import { sendApprovedWebhook } from "../../../lib/newsletter/webhook";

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

	if (typeof body.id !== "string" || body.id.trim().length === 0) {
		return apiError(400, "Identificador de boletín inválido.", { code: "invalid_input" });
	}
	const id = body.id.trim();

	let note: string | undefined;
	if (body.note !== undefined) {
		if (typeof body.note !== "string") {
			return apiError(400, "La nota de aprobación debe ser texto.", { code: "invalid_input" });
		}
		note = body.note;
	}

	const actor = user.email || user.id || "revisor";
	try {
		const approved = await approveNewsletter(id, actor, note);
		const exportResult = await syncExportsSafe();
		const highlights = await getHighlightsByIds(approved.highlightIds);
		const webhook = await sendApprovedWebhook(approved, highlights);
		if (webhook.configured) {
			await setNewsletterWebhookResult(
				id,
				webhook.ok ? "sent" : "failed",
				webhook.ok ? null : webhook.error,
			);
		} else {
			await setNewsletterWebhookResult(id, "not_configured");
		}
		const newsletter = (await getNewsletterById(id)) ?? approved;
		return privateJson({ ok: true, newsletter, export: exportResult, webhook });
	} catch (error) {
		return newsletterErrorResponse(error, "Error interno al aprobar el boletín.");
	}
};
