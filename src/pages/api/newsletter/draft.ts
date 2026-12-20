import type { APIRoute } from "astro";
import {
	apiError,
	checkSameOrigin,
	isNewsletterReviewer,
	privateJson,
} from "../../../lib/newsletter/access";
import { isIsoDate } from "../../../lib/newsletter/dates";
import { newsletterErrorResponse, syncExportsSafe } from "../../../lib/newsletter/generate";
import { newId, updateDraft } from "../../../lib/newsletter/store";
import type { Pildora } from "../../../lib/newsletter/types";

export const prerender = false;

const MAX_PILDORAS = 50;
const MAX_TITLE_LENGTH = 300;
const MAX_BODY_LENGTH = 4000;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,120}$/;

function sanitizePildoras(raw: unknown): { pildoras: Pildora[] } | { error: string } {
	if (!Array.isArray(raw)) return { error: "El campo píldoras debe ser una lista." };
	if (raw.length > MAX_PILDORAS) {
		return { error: `No se pueden incluir más de ${MAX_PILDORAS} píldoras.` };
	}
	const result: Pildora[] = [];
	const usedIds = new Set<string>();
	for (let index = 0; index < raw.length; index += 1) {
		const item: unknown = raw[index];
		if (typeof item !== "object" || item === null || Array.isArray(item)) {
			return { error: `La píldora ${index + 1} no es un objeto válido.` };
		}
		const titleRaw = "title" in item ? item.title : undefined;
		const bodyRaw = "body" in item ? item.body : undefined;
		if (typeof titleRaw !== "string" || typeof bodyRaw !== "string") {
			return { error: `La píldora ${index + 1} debe tener título y texto.` };
		}
		const title = titleRaw.trim();
		const body = bodyRaw.trim();
		if (title.length === 0) return { error: `La píldora ${index + 1} no tiene título.` };
		if (body.length === 0) return { error: `La píldora ${index + 1} no tiene texto.` };
		if (title.length > MAX_TITLE_LENGTH) {
			return { error: `El título de la píldora ${index + 1} supera los ${MAX_TITLE_LENGTH} caracteres.` };
		}
		if (body.length > MAX_BODY_LENGTH) {
			return { error: `El texto de la píldora ${index + 1} supera los ${MAX_BODY_LENGTH} caracteres.` };
		}

		let id = "id" in item && typeof item.id === "string" ? item.id.trim() : "";
		if (!ID_PATTERN.test(id) || usedIds.has(id)) {
			id = newId("p");
			while (usedIds.has(id)) id = newId("p");
		}
		usedIds.add(id);
		result.push({ id, title, body });
	}
	return { pildoras: result };
}

export const PATCH: APIRoute = async ({ request, url, locals }) => {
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

	const patch: { pildoras?: Pildora[]; newsletterDate?: string } = {};
	if (body.pildoras !== undefined) {
		const sanitized = sanitizePildoras(body.pildoras);
		if ("error" in sanitized) {
			return apiError(400, sanitized.error, { code: "invalid_input" });
		}
		patch.pildoras = sanitized.pildoras;
	}
	if (body.newsletterDate !== undefined) {
		if (!isIsoDate(body.newsletterDate)) {
			return apiError(400, "La fecha del boletín no es válida (usa YYYY-MM-DD).", {
				code: "invalid_input",
			});
		}
		patch.newsletterDate = body.newsletterDate;
	}

	const actor = user.email || user.id || "revisor";
	try {
		const newsletter = await updateDraft(id, patch, actor);
		const exportResult = await syncExportsSafe();
		return privateJson({ ok: true, newsletter, export: exportResult });
	} catch (error) {
		return newsletterErrorResponse(error, "Error interno al guardar el borrador.");
	}
};
