import type { NextcloudConfig } from "./config";

/**
 * Minimal Nextcloud WebDAV uploader (MKCOL for folders + PUT for files).
 * Errors are returned as friendly Spanish messages and never include
 * credentials or Authorization headers.
 */

export interface NextcloudFile {
	name: string;
	data: Buffer | string;
	contentType: string;
}

export interface NextcloudUploadResult {
	ok: boolean;
	paths: string[];
	error?: string;
}

const REQUEST_TIMEOUT_MS = 15_000;
const MKCOL_OK_STATUSES = new Set([200, 201, 204, 301, 405]);
const PUT_OK_STATUSES = new Set([200, 201, 204]);

function errorText(error: unknown): string {
	if (error instanceof Error) {
		if (error.name === "TimeoutError" || error.name === "AbortError") {
			return "tiempo de espera agotado";
		}
		return error.message || "error de red";
	}
	return "error de red";
}

function statusText(status: number, statusText: string): string {
	return statusText ? `HTTP ${status} ${statusText}` : `HTTP ${status}`;
}

function normalizeFolder(folder: string): string {
	return folder
		.split("/")
		.map((segment) => segment.trim())
		.filter(Boolean)
		.join("/");
}

/**
 * Upload files into `config.folder` on the Nextcloud WebDAV endpoint,
 * creating missing folder segments with MKCOL first.
 */
export async function uploadToNextcloud(
	config: NextcloudConfig,
	files: NextcloudFile[],
): Promise<NextcloudUploadResult> {
	const paths: string[] = [];
	const baseUrl = `${config.url.replace(/\/+$/, "")}/remote.php/dav/files/${encodeURIComponent(config.user)}`;
	const folder = normalizeFolder(config.folder);
	const folderSegments = folder ? folder.split("/") : [];
	const authorization = `Basic ${Buffer.from(`${config.user}:${config.password}`, "utf8").toString("base64")}`;
	const authHeaders = { Authorization: authorization };

	let folderUrl = baseUrl;
	for (let index = 0; index < folderSegments.length; index++) {
		const segment = folderSegments[index]!;
		folderUrl = `${folderUrl}/${encodeURIComponent(segment)}`;
		const label = folderSegments.slice(0, index + 1).join("/");
		let response: Response;
		try {
			response = await fetch(folderUrl, {
				method: "MKCOL",
				headers: authHeaders,
				redirect: "follow",
				signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
			});
		} catch (error) {
			return {
				ok: false,
				paths,
				error: `No se pudo conectar con Nextcloud al crear la carpeta "${label}": ${errorText(error)}.`,
			};
		}
		if (!MKCOL_OK_STATUSES.has(response.status)) {
			return {
				ok: false,
				paths,
				error: `No se pudo crear la carpeta "${label}" en Nextcloud (${statusText(response.status, response.statusText)}).`,
			};
		}
	}

	for (const file of files) {
		const encodedName = encodeURIComponent(file.name);
		const targetUrl = `${folderUrl}/${encodedName}`;
		const body =
			typeof file.data === "string" ? file.data : (file.data as unknown as BodyInit);
		let response: Response;
		try {
			response = await fetch(targetUrl, {
				method: "PUT",
				headers: {
					...authHeaders,
					"Content-Type": file.contentType,
				},
				body,
				redirect: "follow",
				signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
			});
		} catch (error) {
			return {
				ok: false,
				paths,
				error: `No se pudo conectar con Nextcloud al subir "${file.name}": ${errorText(error)}.`,
			};
		}
		if (!PUT_OK_STATUSES.has(response.status)) {
			return {
				ok: false,
				paths,
				error: `No se pudo subir "${file.name}" a Nextcloud (${statusText(response.status, response.statusText)}).`,
			};
		}
		paths.push(folder ? `${folder}/${file.name}` : file.name);
	}

	return { ok: true, paths };
}
