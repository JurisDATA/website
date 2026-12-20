import type { APIRoute } from "astro";
import { apiError, bearerMatches, privateJson } from "../../../lib/newsletter/access";
import { getCronSecret } from "../../../lib/newsletter/config";
import { isIsoDate } from "../../../lib/newsletter/dates";
import { createNewsletterFromHighlights, newsletterErrorResponse } from "../../../lib/newsletter/generate";
import { getOpenDraft, getPendingHighlights } from "../../../lib/newsletter/store";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const secret = getCronSecret();
	if (!secret) return apiError(503, "NEWSLETTER_CRON_SECRET no configurado.");
	if (!bearerMatches(request, secret)) return apiError(401, "No autorizado");

	let body: Record<string, unknown> = {};
	const raw = await request.text().catch(() => "");
	if (raw.trim().length > 0) {
		try {
			const parsed: unknown = JSON.parse(raw);
			if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
				return apiError(400, "Cuerpo de la solicitud inválido.", { code: "invalid_input" });
			}
			body = parsed as Record<string, unknown>;
		} catch {
			return apiError(400, "Cuerpo de la solicitud inválido.", { code: "invalid_input" });
		}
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

	try {
		const openDraft = await getOpenDraft();
		if (openDraft) {
			return privateJson({ ok: true, skipped: "draft_exists", newsletterId: openDraft.id });
		}
		const pending = await getPendingHighlights();
		if (pending.length === 0) {
			return privateJson({ ok: true, skipped: "no_highlights" });
		}
		const { newsletter, exportResult } = await createNewsletterFromHighlights({
			highlights: pending,
			newsletterDate,
			actor: "newsletter-cron",
			manual: false,
		});
		return privateJson({ ok: true, generated: true, newsletter, export: exportResult }, 201);
	} catch (error) {
		return newsletterErrorResponse(error, "Error interno al generar el boletín.");
	}
};
