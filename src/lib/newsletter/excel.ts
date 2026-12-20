import ExcelJS from "exceljs";
import type { Workbook, Worksheet } from "exceljs";
import { buildAcumbamailPayload, type AcumbamailPayload } from "./email";
import type {
	Highlight,
	Newsletter,
	NewsletterStatus,
	NewsletterStore,
} from "./types";

/**
 * Excel + JSON snapshots of the newsletter store for the team's Nextcloud
 * folder. All dates are written as plain `YYYY-MM-DD` strings so Excel never
 * applies a timezone shift.
 */

const STATUS_LABELS_ES: Record<NewsletterStatus, string> = {
	draft: "Borrador",
	approved: "Aprobado",
	sent: "Enviado",
};

interface SheetColumn {
	header: string;
	key: string;
	width: number;
}

function isoDateText(value: string | null | undefined): string {
	if (!value) return "";
	const match = /^\d{4}-\d{2}-\d{2}/.exec(value);
	return match ? match[0] : value;
}

function addSheet(
	workbook: Workbook,
	name: string,
	columns: SheetColumn[],
	rows: Array<Record<string, string | number>>,
): Worksheet {
	const worksheet = workbook.addWorksheet(name, {
		views: [{ state: "frozen", ySplit: 1 }],
	});
	worksheet.columns = columns;
	for (const row of rows) worksheet.addRow(row);

	const headerRow = worksheet.getRow(1);
	headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
	headerRow.fill = {
		type: "pattern",
		pattern: "solid",
		fgColor: { argb: "FF1F4E78" },
	};
	headerRow.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
	headerRow.height = 22;

	worksheet.autoFilter = {
		from: { row: 1, column: 1 },
		to: { row: 1, column: columns.length },
	};

	for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
		worksheet.getRow(rowNumber).alignment = { vertical: "top", wrapText: true };
	}
	return worksheet;
}

function sortedHighlights(store: NewsletterStore): Highlight[] {
	return [...store.highlights].sort(
		(a, b) => b.briefDate.localeCompare(a.briefDate) || a.createdAt.localeCompare(b.createdAt),
	);
}

function sortedNewsletters(store: NewsletterStore): Newsletter[] {
	return [...store.newsletters].sort(
		(a, b) =>
			b.newsletterDate.localeCompare(a.newsletterDate) ||
			b.createdAt.localeCompare(a.createdAt),
	);
}

function highlightSheetRows(store: NewsletterStore): Array<Record<string, string | number>> {
	const newsletterById = new Map(store.newsletters.map((item) => [item.id, item]));
	return sortedHighlights(store).map((highlight) => {
		const newsletter = highlight.newsletterId
			? newsletterById.get(highlight.newsletterId)
			: undefined;
		const status = newsletter ? STATUS_LABELS_ES[newsletter.status] : "Pendiente";
		return {
			briefDate: highlight.briefDate,
			newsTitle: highlight.newsTitle,
			newsDate: highlight.newsDate,
			highlightedText: highlight.highlightedText,
			newsletterDate: newsletter?.newsletterDate ?? "",
			source: highlight.source,
			url: highlight.url,
			section: highlight.sectionLabel || highlight.section,
			status,
		};
	});
}

function newsletterSheetRows(store: NewsletterStore): Array<Record<string, string | number>> {
	return sortedNewsletters(store).map((newsletter) => ({
		id: newsletter.id,
		newsletterDate: newsletter.newsletterDate,
		week: newsletter.week,
		status: STATUS_LABELS_ES[newsletter.status],
		highlights: newsletter.highlightIds.length,
		pildoras: newsletter.pildoras.length,
		generatedBy: newsletter.generatedBy,
		approvedBy: newsletter.approvedBy ?? "",
		approvedAt: isoDateText(newsletter.approvedAt),
		sentAt: isoDateText(newsletter.sentAt),
	}));
}

function pildoraSheetRows(store: NewsletterStore): Array<Record<string, string | number>> {
	const rows: Array<Record<string, string | number>> = [];
	for (const newsletter of sortedNewsletters(store)) {
		if (newsletter.pildoras.length === 0) continue;
		newsletter.pildoras.forEach((pildora, index) => {
			rows.push({
				newsletterDate: newsletter.newsletterDate,
				number: index + 1,
				title: pildora.title,
				body: pildora.body,
				status: STATUS_LABELS_ES[newsletter.status],
			});
		});
	}
	return rows;
}

/**
 * Build the workbook with sheets "Resaltados", "Boletines" and "Píldoras".
 * The returned Buffer can be written to disk or uploaded to Nextcloud.
 */
export async function buildWorkbookBuffer(store: NewsletterStore): Promise<Buffer> {
	const workbook = new ExcelJS.Workbook();
	workbook.creator = "JurisDATA";
	workbook.created = new Date();
	workbook.modified = new Date();

	addSheet(
		workbook,
		"Resaltados",
		[
			{ header: "Fecha resumen diario", key: "briefDate", width: 14 },
			{ header: "Titular de la noticia", key: "newsTitle", width: 42 },
			{ header: "Fecha de la noticia", key: "newsDate", width: 14 },
			{ header: "Texto resaltado", key: "highlightedText", width: 46 },
			{ header: "Fecha del boletín", key: "newsletterDate", width: 14 },
			{ header: "Fuente", key: "source", width: 22 },
			{ header: "URL", key: "url", width: 46 },
			{ header: "Sección", key: "section", width: 26 },
			{ header: "Estado", key: "status", width: 12 },
		],
		highlightSheetRows(store),
	);

	addSheet(
		workbook,
		"Boletines",
		[
			{ header: "ID", key: "id", width: 30 },
			{ header: "Fecha del boletín", key: "newsletterDate", width: 14 },
			{ header: "Semana", key: "week", width: 11 },
			{ header: "Estado", key: "status", width: 12 },
			{ header: "Resaltados", key: "highlights", width: 11 },
			{ header: "Píldoras", key: "pildoras", width: 10 },
			{ header: "Generado por", key: "generatedBy", width: 22 },
			{ header: "Aprobado por", key: "approvedBy", width: 26 },
			{ header: "Fecha de aprobación", key: "approvedAt", width: 16 },
			{ header: "Enviado el", key: "sentAt", width: 14 },
		],
		newsletterSheetRows(store),
	);

	addSheet(
		workbook,
		"Píldoras",
		[
			{ header: "Fecha del boletín", key: "newsletterDate", width: 14 },
			{ header: "Número", key: "number", width: 8 },
			{ header: "Título", key: "title", width: 36 },
			{ header: "Texto", key: "body", width: 70 },
			{ header: "Estado del boletín", key: "status", width: 14 },
		],
		pildoraSheetRows(store),
	);

	const buffer = await workbook.xlsx.writeBuffer();
	return Buffer.from(buffer as ArrayBuffer);
}

export interface ApprovedNewsletterPayload extends Newsletter {
	highlights: Highlight[];
	acumbamail: AcumbamailPayload;
}

export interface ApprovedNewslettersPayload {
	generatedAt: string;
	newsletters: ApprovedNewsletterPayload[];
}

/**
 * JSON payload of approved/sent newsletters (with píldoras and full
 * highlights) for the teammate's sending system.
 */
export function buildApprovedPayload(store: NewsletterStore): ApprovedNewslettersPayload {
	const highlightById = new Map(store.highlights.map((item) => [item.id, item]));
	const published = sortedNewsletters(store).filter(
		(newsletter) => newsletter.status === "approved" || newsletter.status === "sent",
	);
	const newsletters: ApprovedNewsletterPayload[] = published.map((newsletter) => {
		const highlights: Highlight[] = [];
		for (const id of newsletter.highlightIds) {
			const highlight = highlightById.get(id);
			if (highlight) highlights.push(highlight);
		}
		return { ...newsletter, highlights, acumbamail: buildAcumbamailPayload(newsletter) };
	});
	return {
		generatedAt: new Date().toISOString(),
		newsletters,
	};
}
