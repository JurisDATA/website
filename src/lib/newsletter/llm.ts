/**
 * OpenAI-compatible chat-completions client for the newsletter píldoras.
 * Uses the master prompt as system message and the built material as user
 * message. Never leaks the API key or full provider payloads in errors.
 */

import { getLlmConfig } from "./config";
import { parsePildoras } from "./pildoras";
import { buildPildorasUserMessage, PROMPT_MAESTRO_PILDORAS } from "./prompt";
import { NewsletterError, type Pildora } from "./types";

const LLM_TIMEOUT_MS = 90_000;
const MAX_PROVIDER_ERROR_CHARS = 200;

function truncateReason(value: string): string {
	return value.replace(/\s+/g, " ").trim().slice(0, MAX_PROVIDER_ERROR_CHARS);
}

function extractText(content: unknown): string {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	const parts: string[] = [];
	for (const part of content) {
		if (typeof part === "string") {
			parts.push(part);
			continue;
		}
		if (typeof part !== "object" || part === null) continue;
		if ("text" in part && typeof part.text === "string") parts.push(part.text);
		else if ("content" in part && typeof part.content === "string") parts.push(part.content);
	}
	return parts.join("\n");
}

function extractProviderError(rawText: string, apiKey: string): string {
	let detail = "";
	try {
		const parsed: unknown = JSON.parse(rawText);
		if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
			if ("error" in parsed) {
				const err = parsed.error;
				if (typeof err === "string") detail = err;
				else if (
					typeof err === "object" &&
					err !== null &&
					"message" in err &&
					typeof err.message === "string"
				) {
					detail = err.message;
				}
			}
			if (!detail && "message" in parsed && typeof parsed.message === "string") {
				detail = parsed.message;
			}
		}
	} catch {
		// Fall through to raw text.
	}
	if (!detail) detail = rawText;
	if (apiKey) detail = detail.split(apiKey).join("[redacted]");
	return truncateReason(detail);
}

function friendlyFetchError(error: unknown): string {
	if (error instanceof Error) {
		if (error.name === "TimeoutError" || error.name === "AbortError") {
			return "tiempo de espera agotado";
		}
		return truncateReason(error.message || error.name);
	}
	return "error de red";
}

export interface GeneratePildorasResult {
	pildoras: Pildora[];
	model: string;
}

export async function generatePildorasWithLlm(material: string): Promise<GeneratePildorasResult> {
	const { apiUrl, model, apiKey } = getLlmConfig();
	if (!apiKey) {
		throw new NewsletterError(
			"llm_not_configured",
			"La generación automática no está configurada. Define NEWSLETTER_LLM_API_KEY (y opcionalmente NEWSLETTER_LLM_API_URL y NEWSLETTER_LLM_MODEL).",
		);
	}

	let response: Response;
	try {
		response = await fetch(`${apiUrl}/chat/completions`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${apiKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				model,
				temperature: 0.4,
				messages: [
					{ role: "system", content: PROMPT_MAESTRO_PILDORAS },
					{ role: "user", content: buildPildorasUserMessage(material) },
				],
			}),
			signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
		});
	} catch (error) {
		throw new NewsletterError(
			"llm_error",
			`No se pudo generar el boletín con IA: ${friendlyFetchError(error)}`,
		);
	}

	let rawText = "";
	try {
		rawText = await response.text();
	} catch (error) {
		throw new NewsletterError(
			"llm_error",
			`No se pudo generar el boletín con IA: ${friendlyFetchError(error)}`,
		);
	}

	if (!response.ok) {
		const detail = extractProviderError(rawText, apiKey);
		const reason = detail ? `HTTP ${response.status}: ${detail}` : `HTTP ${response.status}`;
		throw new NewsletterError("llm_error", `No se pudo generar el boletín con IA: ${reason}`);
	}

	let data: unknown;
	try {
		data = JSON.parse(rawText);
	} catch {
		throw new NewsletterError(
			"llm_error",
			"No se pudo generar el boletín con IA: el proveedor devolvió una respuesta que no es JSON válido.",
		);
	}

	let choices: unknown;
	if (typeof data === "object" && data !== null && !Array.isArray(data) && "choices" in data) {
		choices = data.choices;
	}
	const first = Array.isArray(choices) ? choices[0] : undefined;
	let content: unknown;
	if (typeof first === "object" && first !== null && !Array.isArray(first) && "message" in first) {
		const message = first.message;
		if (
			typeof message === "object" &&
			message !== null &&
			!Array.isArray(message) &&
			"content" in message
		) {
			content = message.content;
		}
	}
	const text = extractText(content);
	const pildoras = parsePildoras(text);
	if (pildoras.length === 0) {
		throw new NewsletterError(
			"llm_error",
			"El modelo no devolvió píldoras con el formato esperado.",
		);
	}
	return { pildoras, model };
}
