/**
 * Shared types for the JurisDATA daily-brief → weekly newsletter workflow.
 *
 * The store is persisted as JSON in the mounted `data/` volume (see store.ts).
 * All user-visible text and content is Spanish.
 */

export type NewsletterStatus = "draft" | "approved" | "sent";

/** A fragment selected by a human inside a daily brief news item. */
export interface Highlight {
	id: string;
	/** Fecha del resumen diario (YYYY-MM-DD, Europe/Berlin). */
	briefDate: string;
	/** Section key of the brief: cyber, reg, ai, models, tips, latam, colombia. */
	section: string;
	sectionLabel: string;
	newsTitle: string;
	/** Fecha de la noticia (YYYY-MM-DD). */
	newsDate: string;
	source: string;
	url: string;
	/** Texto exacto resaltado por la persona. */
	highlightedText: string;
	/** Paragraph / context that contains the highlight. */
	context: string;
	createdBy: string;
	createdById: string;
	createdAt: string;
	/** Newsletter that included this highlight; null while pending. */
	newsletterId: string | null;
}

/** One editorial "píldora" (title + body) generated from highlights. */
export interface Pildora {
	id: string;
	title: string;
	body: string;
}

export interface NewsletterHistoryEntry {
	at: string;
	by: string;
	action: string;
	detail?: string;
}

/** A weekly newsletter draft / approved / sent issue. */
export interface Newsletter {
	id: string;
	/** Fecha del boletín (YYYY-MM-DD). Editable by reviewers before approval. */
	newsletterDate: string;
	/** ISO week label, e.g. 2026-W51. */
	week: string;
	status: NewsletterStatus;
	pildoras: Pildora[];
	highlightIds: string[];
	briefDates: string[];
	generatedAt: string;
	/** Model name, or "manual" when created without IA. */
	generatedBy: string;
	model: string | null;
	createdAt: string;
	updatedAt: string;
	editedBy: string | null;
	editedAt: string | null;
	approvedBy: string | null;
	approvedAt: string | null;
	approvedNote: string | null;
	sentAt: string | null;
	webhookStatus: "not_configured" | "sent" | "failed" | null;
	webhookError: string | null;
	history: NewsletterHistoryEntry[];
}

export interface ExportRecord {
	at: string;
	ok: boolean;
	nextcloud: "ok" | "not_configured" | "error";
	nextcloudPath: string | null;
	localPath: string | null;
	error: string | null;
}

export interface NewsletterStore {
	version: 1;
	highlights: Highlight[];
	newsletters: Newsletter[];
	exports: ExportRecord[];
}

export class NewsletterError extends Error {
	code: string;
	constructor(code: string, message: string) {
		super(message);
		this.name = "NewsletterError";
		this.code = code;
	}
}

export function emptyStore(): NewsletterStore {
	return { version: 1, highlights: [], newsletters: [], exports: [] };
}
