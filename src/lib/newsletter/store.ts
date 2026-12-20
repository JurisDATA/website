import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStoreDir } from "./config";
import {
	NewsletterError,
	emptyStore,
	type ExportRecord,
	type Highlight,
	type Newsletter,
	type NewsletterStore,
	type Pildora,
} from "./types";

const STORE_FILENAME = "store.json";
const MAX_EXPORT_RECORDS = 50;

interface StoreLockState {
	queue: Promise<unknown>;
}

const globalStore = globalThis as typeof globalThis & {
	__jurisdataNewsletterLock?: StoreLockState;
};

function lockState(): StoreLockState {
	globalStore.__jurisdataNewsletterLock ??= { queue: Promise.resolve() };
	return globalStore.__jurisdataNewsletterLock;
}

function storeFilePath(): string {
	return path.join(getStoreDir(), STORE_FILENAME);
}

function normalizeStore(raw: unknown): NewsletterStore {
	const base = emptyStore();
	if (!raw || typeof raw !== "object") return base;
	const source = raw as Partial<NewsletterStore>;
	return {
		version: 1,
		highlights: Array.isArray(source.highlights) ? source.highlights : [],
		newsletters: Array.isArray(source.newsletters) ? source.newsletters : [],
		exports: Array.isArray(source.exports) ? source.exports : [],
	};
}

/** Read the store from disk. Missing file → empty store; corrupt JSON throws. */
export async function readStore(): Promise<NewsletterStore> {
	try {
		const text = await readFile(storeFilePath(), "utf8");
		return normalizeStore(JSON.parse(text));
	} catch (error) {
		if ((error as NodeJS.ErrnoException)?.code === "ENOENT") return emptyStore();
		throw new Error(
			`No se pudo leer el almacén del boletín (${storeFilePath()}): ${(error as Error).message}`,
		);
	}
}

async function writeStore(store: NewsletterStore): Promise<void> {
	const dir = getStoreDir();
	await mkdir(dir, { recursive: true });
	const target = path.join(dir, STORE_FILENAME);
	const tmp = path.join(dir, `${STORE_FILENAME}.${process.pid}.${Date.now()}.tmp`);
	await writeFile(tmp, `${JSON.stringify(store, null, 2)}\n`, "utf8");
	await rename(tmp, target);
}

/** Serialized read-modify-write against the JSON store. */
export async function updateStore<T>(mutator: (store: NewsletterStore) => T | Promise<T>): Promise<T> {
	const state = lockState();
	const run = state.queue.then(async () => {
		const store = await readStore();
		const result = await mutator(store);
		await writeStore(store);
		return result;
	});
	state.queue = run.then(
		() => undefined,
		() => undefined,
	);
	return run;
}

export function newId(prefix: string): string {
	return `${prefix}_${randomUUID()}`;
}

export interface AddHighlightInput {
	briefDate: string;
	section: string;
	sectionLabel: string;
	newsTitle: string;
	newsDate: string;
	source: string;
	url: string;
	highlightedText: string;
	context: string;
	createdBy: string;
	createdById: string;
}

function normalizedHighlightText(value: string): string {
	return value.replace(/\s+/g, " ").trim().toLowerCase();
}

/** Add a highlight (deduplicated by brief date + URL + selected text). */
export async function addHighlight(
	input: AddHighlightInput,
): Promise<{ highlight: Highlight; created: boolean }> {
	return updateStore((store) => {
		const needle = normalizedHighlightText(input.highlightedText);
		const existing = store.highlights.find(
			(item) =>
				item.briefDate === input.briefDate &&
				item.url === input.url &&
				normalizedHighlightText(item.highlightedText) === needle,
		);
		if (existing) return { highlight: existing, created: false };

		const highlight: Highlight = {
			id: newId("hl"),
			...input,
			highlightedText: input.highlightedText.trim(),
			createdAt: new Date().toISOString(),
			newsletterId: null,
		};
		store.highlights.push(highlight);
		return { highlight, created: true };
	});
}

export async function deleteHighlight(
	id: string,
): Promise<{ deleted: boolean; reason?: "not_found" | "in_newsletter" }> {
	return updateStore((store) => {
		const index = store.highlights.findIndex((item) => item.id === id);
		if (index === -1) return { deleted: false, reason: "not_found" };
		const highlight = store.highlights[index];
		if (!highlight) return { deleted: false, reason: "not_found" };
		if (highlight.newsletterId) return { deleted: false, reason: "in_newsletter" };
		store.highlights.splice(index, 1);
		return { deleted: true };
	});
}

export async function getHighlightsForBrief(briefDate: string): Promise<Highlight[]> {
	const store = await readStore();
	return store.highlights
		.filter((item) => item.briefDate === briefDate)
		.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getPendingHighlights(): Promise<Highlight[]> {
	const store = await readStore();
	return store.highlights
		.filter((item) => item.newsletterId === null)
		.sort((a, b) => b.briefDate.localeCompare(a.briefDate) || a.createdAt.localeCompare(b.createdAt));
}

export async function getOpenDraft(): Promise<Newsletter | null> {
	const store = await readStore();
	const drafts = store.newsletters.filter((item) => item.status === "draft");
	drafts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
	return drafts[0] ?? null;
}

export interface CreateDraftInput {
	newsletterDate: string;
	week: string;
	pildoras: Pildora[];
	highlightIds: string[];
	generatedBy: string;
	model: string | null;
	actor: string;
}

/** Create the single open newsletter draft and assign pending highlights to it. */
export async function createDraft(input: CreateDraftInput): Promise<Newsletter> {
	return updateStore((store) => {
		if (store.newsletters.some((item) => item.status === "draft")) {
			throw new NewsletterError("draft_exists", "Ya existe un borrador de boletín abierto.");
		}
		if (input.highlightIds.length === 0) {
			throw new NewsletterError("no_highlights", "No hay resaltados pendientes para generar el boletín.");
		}
		const id = newId("nl");
		const now = new Date().toISOString();
		const byId = new Map(store.highlights.map((item) => [item.id, item]));
		const selected: Highlight[] = [];
		for (const highlightId of input.highlightIds) {
			const highlight = byId.get(highlightId);
			if (!highlight) {
				throw new NewsletterError("not_found", `Resaltado no encontrado: ${highlightId}`);
			}
			if (highlight.newsletterId !== null) {
				throw new NewsletterError("in_newsletter", `El resaltado ${highlightId} ya está en otro boletín.`);
			}
			selected.push(highlight);
		}
		const briefDates = [...new Set(selected.map((item) => item.briefDate))].sort().reverse();
		const newsletter: Newsletter = {
			id,
			newsletterDate: input.newsletterDate,
			week: input.week,
			status: "draft",
			pildoras: input.pildoras,
			highlightIds: [...input.highlightIds],
			briefDates,
			generatedAt: now,
			generatedBy: input.generatedBy,
			model: input.model,
			createdAt: now,
			updatedAt: now,
			editedBy: null,
			editedAt: null,
			approvedBy: null,
			approvedAt: null,
			approvedNote: null,
			sentAt: null,
			webhookStatus: null,
			webhookError: null,
			history: [{ at: now, by: input.actor, action: "generated", detail: input.model ?? input.generatedBy }],
		};
		for (const highlight of selected) highlight.newsletterId = id;
		store.newsletters.push(newsletter);
		return newsletter;
	});
}

export interface DraftPatch {
	pildoras?: Pildora[];
	newsletterDate?: string;
}

/** Edit a draft's píldoras and/or newsletter date. Reviewer-only at the route layer. */
export async function updateDraft(
	id: string,
	patch: DraftPatch,
	actor: string,
): Promise<Newsletter> {
	return updateStore((store) => {
		const newsletter = store.newsletters.find((item) => item.id === id);
		if (!newsletter) throw new NewsletterError("not_found", "Borrador no encontrado.");
		if (newsletter.status !== "draft") {
			throw new NewsletterError("invalid_status", "Solo se puede editar un borrador en estado borrador.");
		}
		if (patch.pildoras !== undefined) newsletter.pildoras = patch.pildoras;
		if (patch.newsletterDate !== undefined) newsletter.newsletterDate = patch.newsletterDate;
		const now = new Date().toISOString();
		newsletter.editedBy = actor;
		newsletter.editedAt = now;
		newsletter.updatedAt = now;
		newsletter.history.push({ at: now, by: actor, action: "edited" });
		return newsletter;
	});
}

/** Replace the píldoras of an open draft (regeneration) without touching its highlights. */
export async function replaceDraftPildoras(
	id: string,
	pildoras: Pildora[],
	generatedBy: string,
	model: string | null,
	actor: string,
): Promise<Newsletter> {
	return updateStore((store) => {
		const newsletter = store.newsletters.find((item) => item.id === id);
		if (!newsletter) throw new NewsletterError("not_found", "Borrador no encontrado.");
		if (newsletter.status !== "draft") {
			throw new NewsletterError("invalid_status", "Solo se puede regenerar un borrador en estado borrador.");
		}
		const now = new Date().toISOString();
		newsletter.pildoras = pildoras;
		newsletter.generatedAt = now;
		newsletter.generatedBy = generatedBy;
		newsletter.model = model;
		newsletter.updatedAt = now;
		newsletter.history.push({ at: now, by: actor, action: "regenerated", detail: model ?? generatedBy });
		return newsletter;
	});
}

/** Approve a draft. Requires at least one non-empty píldora. */
export async function approveNewsletter(
	id: string,
	reviewer: string,
	note?: string,
): Promise<Newsletter> {
	return updateStore((store) => {
		const newsletter = store.newsletters.find((item) => item.id === id);
		if (!newsletter) throw new NewsletterError("not_found", "Boletín no encontrado.");
		if (newsletter.status !== "draft") {
			throw new NewsletterError("invalid_status", "El boletín ya fue aprobado o enviado.");
		}
		if (newsletter.pildoras.length === 0) {
			throw new NewsletterError("invalid_input", "Agrega al menos una píldora antes de aprobar.");
		}
		const invalid = newsletter.pildoras.find(
			(item) => item.title.trim().length === 0 || item.body.trim().length === 0,
		);
		if (invalid) {
			throw new NewsletterError("invalid_input", "Todas las píldoras deben tener título y texto.");
		}
		const now = new Date().toISOString();
		newsletter.status = "approved";
		newsletter.approvedBy = reviewer;
		newsletter.approvedAt = now;
		newsletter.approvedNote = note?.trim() || null;
		newsletter.updatedAt = now;
		newsletter.history.push({ at: now, by: reviewer, action: "approved", detail: note?.trim() || undefined });
		return newsletter;
	});
}

/** Mark an approved newsletter as sent (called by the teammate's sending system). */
export async function markNewsletterSent(id: string, actor: string): Promise<Newsletter> {
	return updateStore((store) => {
		const newsletter = store.newsletters.find((item) => item.id === id);
		if (!newsletter) throw new NewsletterError("not_found", "Boletín no encontrado.");
		if (newsletter.status === "draft") {
			throw new NewsletterError("invalid_status", "Un boletín en borrador no puede marcarse como enviado.");
		}
		if (newsletter.status === "sent") return newsletter;
		const now = new Date().toISOString();
		newsletter.status = "sent";
		newsletter.sentAt = now;
		newsletter.updatedAt = now;
		newsletter.history.push({ at: now, by: actor, action: "sent" });
		return newsletter;
	});
}

export async function setNewsletterWebhookResult(
	id: string,
	status: "not_configured" | "sent" | "failed",
	error?: string | null,
): Promise<void> {
	await updateStore((store) => {
		const newsletter = store.newsletters.find((item) => item.id === id);
		if (!newsletter) return;
		newsletter.webhookStatus = status;
		newsletter.webhookError = error?.trim() || null;
	});
}

export async function recordExport(record: ExportRecord): Promise<void> {
	await updateStore((store) => {
		store.exports.push(record);
		if (store.exports.length > MAX_EXPORT_RECORDS) {
			store.exports.splice(0, store.exports.length - MAX_EXPORT_RECORDS);
		}
	});
}

export async function getNewsletterById(id: string): Promise<Newsletter | null> {
	const store = await readStore();
	return store.newsletters.find((item) => item.id === id) ?? null;
}

export async function listNewsletters(): Promise<Newsletter[]> {
	const store = await readStore();
	return [...store.newsletters].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getLatestApprovedOrSent(): Promise<Newsletter | null> {
	const store = await readStore();
	const published = store.newsletters.filter(
		(item) => item.status === "approved" || item.status === "sent",
	);
	published.sort((a, b) => (b.approvedAt ?? b.updatedAt).localeCompare(a.approvedAt ?? a.updatedAt));
	return published[0] ?? null;
}

export async function getHighlightsByIds(ids: string[]): Promise<Highlight[]> {
	const store = await readStore();
	const byId = new Map(store.highlights.map((item) => [item.id, item]));
	return ids.map((id) => byId.get(id)).filter((item): item is Highlight => Boolean(item));
}
