import type { APIRoute } from "astro";
import {
	apiError,
	checkSameOrigin,
	isDailyBriefViewer,
	privateJson,
} from "../../../lib/newsletter/access";
import { findBriefItem, locateHighlightContext } from "../../../lib/newsletter/brief-data";
import { isIsoDate } from "../../../lib/newsletter/dates";
import { syncExports, type SyncExportsResult } from "../../../lib/newsletter/export";
import { addHighlight, deleteHighlight, readStore } from "../../../lib/newsletter/store";

export const prerender = false;

interface ViewerUser {
	id?: string | null;
	email?: string | null;
}

type JsonObjectResult =
	| { ok: true; value: Record<string, unknown> }
	| { ok: false };

async function readJsonObject(request: Request): Promise<JsonObjectResult> {
	try {
		const parsed: unknown = await request.json();
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
			return { ok: false };
		}
		return { ok: true, value: parsed as Record<string, unknown> };
	} catch {
		return { ok: false };
	}
}

async function idFromDeleteRequest(request: Request, url: URL): Promise<string> {
	const fromQuery = (url.searchParams.get("id") ?? "").trim();
	if (fromQuery) return fromQuery;
	const body = await readJsonObject(request);
	if (!body.ok) return "";
	const id = body.value.id;
	return typeof id === "string" ? id.trim() : "";
}

function unexpectedError(error: unknown): Response {
	console.error("[newsletter/highlights]", error);
	return apiError(500, "Error interno del servidor.");
}

async function safeSyncExports(): Promise<SyncExportsResult> {
	try {
		return await syncExports();
	} catch (error) {
		console.error("[newsletter/highlights] Error al sincronizar la exportación:", error);
		return {
			ok: false,
			nextcloud: "error",
			nextcloudPath: null,
			localPath: null,
			error: "No se pudo sincronizar la exportación.",
			at: new Date().toISOString(),
		};
	}
}

export const GET: APIRoute = async ({ locals, url }) => {
	try {
		const user = locals.user;
		if (!user) return apiError(401, "Debes iniciar sesión.");
		if (!isDailyBriefViewer(user)) {
			return apiError(403, "No tienes permiso para realizar esta acción.");
		}

		const rawBriefDate = url.searchParams.get("briefDate");
		const briefDate = rawBriefDate?.trim() ?? "";
		if (briefDate && !isIsoDate(briefDate)) {
			return apiError(400, "La fecha del resumen diario no es válida.");
		}

		const store = await readStore();
		const highlights = store.highlights
			.filter((item) => !briefDate || item.briefDate === briefDate)
			.sort(
				(a, b) =>
					b.briefDate.localeCompare(a.briefDate) || a.createdAt.localeCompare(b.createdAt),
			);
		return privateJson({ ok: true, highlights });
	} catch (error) {
		return unexpectedError(error);
	}
};

export const POST: APIRoute = async ({ request, locals, url }) => {
	try {
		const user = locals.user;
		if (!user) return apiError(401, "Debes iniciar sesión.");
		if (!isDailyBriefViewer(user)) {
			return apiError(403, "No tienes permiso para realizar esta acción.");
		}
		if (!checkSameOrigin(request, url, locals.emdash?.config?.siteUrl)) {
			return apiError(403, "El origen de la solicitud no está permitido.");
		}

		const body = await readJsonObject(request);
		if (!body.ok) {
			return apiError(400, "El cuerpo de la solicitud no es un JSON válido.");
		}
		const payload = body.value;
		const briefDate = typeof payload.briefDate === "string" ? payload.briefDate.trim() : "";
		const newsUrl = typeof payload.url === "string" ? payload.url.trim() : "";
		const highlightedText =
			typeof payload.highlightedText === "string" ? payload.highlightedText.trim() : "";

		if (!isIsoDate(briefDate)) {
			return apiError(400, "La fecha del resumen diario no es válida.");
		}
		if (!newsUrl) {
			return apiError(400, "La URL de la noticia es obligatoria.");
		}
		if (highlightedText.length < 3 || highlightedText.length > 2000) {
			return apiError(400, "El texto resaltado debe tener entre 3 y 2000 caracteres.");
		}

		const located = findBriefItem(briefDate, newsUrl);
		if (!located) {
			return apiError(400, "La noticia no pertenece a ese resumen diario.");
		}
		const context = locateHighlightContext(located.item, highlightedText);
		if (!context.matched) {
			return apiError(400, "El texto resaltado debe pertenecer a la noticia.");
		}

		const viewer = user as ViewerUser;
		const createdById = typeof viewer.id === "string" ? viewer.id : "";
		const createdBy =
			(typeof viewer.email === "string" && viewer.email.trim()) || createdById;

		const { highlight, created } = await addHighlight({
			briefDate,
			section: located.section,
			sectionLabel: located.sectionLabel,
			newsTitle: located.item.title,
			newsDate: located.item.date,
			source: located.item.source,
			url: located.item.url,
			highlightedText,
			context: context.context,
			createdBy,
			createdById,
		});

		const exportResult = await safeSyncExports();
		return privateJson(
			{ ok: true, created, highlight, export: exportResult },
			created ? 201 : 200,
		);
	} catch (error) {
		return unexpectedError(error);
	}
};

export const DELETE: APIRoute = async ({ request, locals, url }) => {
	try {
		const user = locals.user;
		if (!user) return apiError(401, "Debes iniciar sesión.");
		if (!isDailyBriefViewer(user)) {
			return apiError(403, "No tienes permiso para realizar esta acción.");
		}
		if (!checkSameOrigin(request, url, locals.emdash?.config?.siteUrl)) {
			return apiError(403, "El origen de la solicitud no está permitido.");
		}

		const id = await idFromDeleteRequest(request, url);
		if (!id) {
			return apiError(400, "Falta el identificador del resaltado.");
		}

		const result = await deleteHighlight(id);
		if (!result.deleted) {
			if (result.reason === "in_newsletter") {
				return apiError(
					409,
					"No se puede eliminar un resaltado que ya pertenece a un boletín.",
				);
			}
			return apiError(404, "Resaltado no encontrado.");
		}

		const exportResult = await safeSyncExports();
		return privateJson({ ok: true, deleted: true, export: exportResult });
	} catch (error) {
		return unexpectedError(error);
	}
};
