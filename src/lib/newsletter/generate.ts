/**
 * Shared newsletter generation orchestration used by /api/newsletter/generate
 * and /api/newsletter/cron. Routes handle auth and HTTP mapping; this module
 * builds material, calls the LLM, persists drafts and runs best-effort exports.
 */

import { apiError } from "./access";
import { isIsoDate, isoWeekLabel, todayInBerlin } from "./dates";
import { syncExports } from "./export";
import { generatePildorasWithLlm } from "./llm";
import { buildMaterial } from "./materials";
import {
	createDraft,
	getHighlightsByIds,
	replaceDraftPildoras,
} from "./store";
import {
	NewsletterError,
	type ExportRecord,
	type Highlight,
	type Newsletter,
	type Pildora,
} from "./types";

export interface CreateNewsletterInput {
	highlights: Highlight[];
	newsletterDate?: string;
	actor: string;
	manual?: boolean;
}

export interface GenerateNewsletterResult {
	newsletter: Newsletter;
	exportResult: ExportRecord;
}

export interface RegenerateDraftInput {
	draft: Newsletter;
	actor: string;
}

function failedExportResult(error: unknown): ExportRecord {
	return {
		ok: false,
		nextcloud: "error",
		nextcloudPath: null,
		localPath: null,
		error: error instanceof Error ? error.message : "No se pudo sincronizar la exportación.",
		at: new Date().toISOString(),
	};
}

/** Run syncExports without failing the caller; errors become an ExportRecord. */
export async function syncExportsSafe(): Promise<ExportRecord> {
	try {
		return await syncExports();
	} catch (error) {
		return failedExportResult(error);
	}
}

export async function createNewsletterFromHighlights(
	input: CreateNewsletterInput,
): Promise<GenerateNewsletterResult> {
	if (input.highlights.length === 0) {
		throw new NewsletterError("no_highlights", "No hay resaltados pendientes para generar el boletín.");
	}
	const newsletterDate = input.newsletterDate ?? todayInBerlin();
	if (!isIsoDate(newsletterDate)) {
		throw new NewsletterError("invalid_input", "La fecha del boletín no es válida (usa YYYY-MM-DD).");
	}
	const week = isoWeekLabel(newsletterDate);
	const highlightIds = input.highlights.map((item) => item.id);

	let pildoras: Pildora[] = [];
	let generatedBy = "manual";
	let model: string | null = null;
	if (!input.manual) {
		const material = buildMaterial(input.highlights);
		const generated = await generatePildorasWithLlm(material);
		pildoras = generated.pildoras;
		generatedBy = generated.model;
		model = generated.model;
	}

	const newsletter = await createDraft({
		newsletterDate,
		week,
		pildoras,
		highlightIds,
		generatedBy,
		model,
		actor: input.actor,
	});
	const exportResult = await syncExportsSafe();
	return { newsletter, exportResult };
}

export async function regenerateDraft(input: RegenerateDraftInput): Promise<GenerateNewsletterResult> {
	const highlights = await getHighlightsByIds(input.draft.highlightIds);
	if (highlights.length === 0) {
		throw new NewsletterError("invalid_input", "El borrador no tiene resaltados.");
	}
	const material = buildMaterial(highlights);
	const { pildoras, model } = await generatePildorasWithLlm(material);
	const newsletter = await replaceDraftPildoras(
		input.draft.id,
		pildoras,
		model,
		model,
		input.actor,
	);
	const exportResult = await syncExportsSafe();
	return { newsletter, exportResult };
}

const NEWSLETTER_ERROR_STATUS: Record<string, number> = {
	llm_not_configured: 503,
	llm_error: 502,
	draft_exists: 409,
	invalid_status: 409,
	in_newsletter: 409,
	no_highlights: 400,
	invalid_input: 400,
	not_found: 404,
};

/** Map a thrown error to the API's Spanish JSON error response. */
export function newsletterErrorResponse(error: unknown, fallbackMessage: string): Response {
	if (error instanceof NewsletterError) {
		const status = NEWSLETTER_ERROR_STATUS[error.code] ?? 400;
		return apiError(status, error.message, { code: error.code });
	}
	console.error(`[newsletter] ${fallbackMessage}`, error);
	return apiError(500, fallbackMessage);
}
