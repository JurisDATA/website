import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
	DEFAULT_APPROVED_FILENAME,
	DEFAULT_XLSX_FILENAME,
	NEXTCLOUD_REQUIRED_ENV,
	getExportsDir,
	getNextcloudConfig,
	getNextcloudMissingEnv,
} from "./config";
import { buildNewsletterEmail, type NewsletterEmail } from "./email";
import { buildApprovedPayload, buildWorkbookBuffer } from "./excel";
import { uploadToNextcloud } from "./nextcloud";
import { readStore, recordExport } from "./store";

/**
 * Export the store to local disk (always) and Nextcloud (when configured).
 * Calls are serialized so concurrent API requests do not race on files.
 */

export interface SyncExportsResult {
	ok: boolean;
	nextcloud: "ok" | "not_configured" | "error";
	nextcloudPath: string | null;
	localPath: string | null;
	error: string | null;
	at: string;
}

const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const JSON_CONTENT_TYPE = "application/json; charset=utf-8";
const HTML_CONTENT_TYPE = "text/html; charset=utf-8";
const TEXT_CONTENT_TYPE = "text/plain; charset=utf-8";

interface ExportQueueState {
	queue: Promise<unknown>;
}

const globalExports = globalThis as typeof globalThis & {
	__jurisdataNewsletterExportQueue?: ExportQueueState;
};

function exportQueue(): ExportQueueState {
	globalExports.__jurisdataNewsletterExportQueue ??= { queue: Promise.resolve() };
	return globalExports.__jurisdataNewsletterExportQueue;
}

function errorText(error: unknown): string {
	if (error instanceof Error && error.message) return error.message;
	if (typeof error === "string" && error) return error;
	return "Error desconocido.";
}

function normalizedFolder(folder: string): string {
	return folder
		.split("/")
		.map((segment) => segment.trim())
		.filter(Boolean)
		.join("/");
}

async function performSyncExports(): Promise<SyncExportsResult> {
	const at = new Date().toISOString();
	let nextcloud: SyncExportsResult["nextcloud"] = "not_configured";
	let nextcloudPath: string | null = null;
	let localPath: string | null = null;
	let localOk = false;
	const errors: string[] = [];

	let xlsxBuffer: Buffer | null = null;
	let approvedJson: string | null = null;
	let newsletterEmails: NewsletterEmail[] = [];
	try {
		const store = await readStore();
		xlsxBuffer = await buildWorkbookBuffer(store);
		approvedJson = `${JSON.stringify(buildApprovedPayload(store), null, 2)}\n`;
		const published = store.newsletters
			.filter((item) => item.status === "approved" || item.status === "sent")
			.sort(
				(a, b) =>
					b.newsletterDate.localeCompare(a.newsletterDate) ||
					b.createdAt.localeCompare(a.createdAt),
			);
		newsletterEmails = published.map((newsletter) => buildNewsletterEmail(newsletter));
	} catch (error) {
		errors.push(`No se pudieron generar los archivos de exportación: ${errorText(error)}`);
	}

	if (xlsxBuffer && approvedJson !== null) {
		try {
			const exportsDir = getExportsDir();
			await mkdir(exportsDir, { recursive: true });
			await writeFile(path.join(exportsDir, DEFAULT_XLSX_FILENAME), xlsxBuffer);
			await writeFile(path.join(exportsDir, DEFAULT_APPROVED_FILENAME), approvedJson, "utf8");
			for (const email of newsletterEmails) {
				await writeFile(path.join(exportsDir, email.htmlFilename), email.html, "utf8");
				await writeFile(path.join(exportsDir, email.textFilename), email.text, "utf8");
			}
			localOk = true;
			localPath = path.posix.join("exports", DEFAULT_XLSX_FILENAME);
		} catch (error) {
			errors.push(`No se pudo guardar la copia local de la exportación: ${errorText(error)}`);
		}
	}

	const config = getNextcloudConfig();
	if (!config) {
		const missing = getNextcloudMissingEnv();
		if (missing.length > 0 && missing.length < NEXTCLOUD_REQUIRED_ENV.length) {
			nextcloud = "error";
			errors.push(`Configuración de Nextcloud incompleta: faltan ${missing.join(", ")}.`);
		} else {
			nextcloud = "not_configured";
		}
	} else if (!xlsxBuffer || approvedJson === null) {
		nextcloud = "error";
		errors.push("No se pudo sincronizar con Nextcloud porque falló la generación de la exportación.");
	} else {
		try {
			const upload = await uploadToNextcloud(config, [
				{ name: config.xlsxFilename, data: xlsxBuffer, contentType: XLSX_CONTENT_TYPE },
				{ name: config.approvedFilename, data: approvedJson, contentType: JSON_CONTENT_TYPE },
				...newsletterEmails.flatMap((email) => [
					{ name: email.htmlFilename, data: email.html, contentType: HTML_CONTENT_TYPE },
					{ name: email.textFilename, data: email.text, contentType: TEXT_CONTENT_TYPE },
				]),
			]);
			if (upload.ok) {
				nextcloud = "ok";
				const folder = normalizedFolder(config.folder);
				nextcloudPath =
					upload.paths[0] ?? (folder ? `${folder}/${config.xlsxFilename}` : config.xlsxFilename);
			} else {
				nextcloud = "error";
				errors.push(upload.error ?? "No se pudo sincronizar con Nextcloud.");
			}
		} catch (error) {
			nextcloud = "error";
			errors.push(`No se pudo sincronizar con Nextcloud: ${errorText(error)}`);
		}
	}

	if (!localOk && errors.length === 0) {
		errors.push("No se pudo guardar la copia local de la exportación.");
	}

	const error = errors.length > 0 ? errors.join(" ") : null;
	const ok = localOk && nextcloud !== "error";
	const result: SyncExportsResult = {
		ok,
		nextcloud,
		nextcloudPath,
		localPath,
		error,
		at,
	};

	try {
		await recordExport(result);
	} catch (recordError) {
		console.error("[newsletter/export] No se pudo registrar la exportación:", recordError);
	}
	return result;
}

/** Serialized export of the newsletter store to local disk and Nextcloud. */
export async function syncExports(): Promise<SyncExportsResult> {
	const state = exportQueue();
	const run = state.queue.then(() => performSyncExports());
	state.queue = run.then(
		() => undefined,
		() => undefined,
	);
	return run;
}
