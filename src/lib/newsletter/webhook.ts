/**
 * Sends the approving notification to the teammate's sending system.
 * Never throws: approval must succeed even when the webhook is down.
 */

import { getWebhookConfig } from "./config";
import { buildAcumbamailPayload } from "./email";
import type { Highlight, Newsletter } from "./types";

const WEBHOOK_TIMEOUT_MS = 10_000;

export interface WebhookResult {
	configured: boolean;
	ok: boolean;
	error: string | null;
}

export async function sendApprovedWebhook(
	newsletter: Newsletter,
	highlights: Highlight[],
): Promise<WebhookResult> {
	const config = getWebhookConfig();
	if (!config) return { configured: false, ok: false, error: null };

	const headers: Record<string, string> = { "Content-Type": "application/json" };
	if (config.secret) headers.Authorization = `Bearer ${config.secret}`;

	try {
		const response = await fetch(config.url, {
			method: "POST",
			headers,
			body: JSON.stringify({
				event: "newsletter.approved",
				newsletter,
				approvedBy: newsletter.approvedBy,
				approvedAt: newsletter.approvedAt,
				highlights,
				acumbamail: buildAcumbamailPayload(newsletter),
			}),
			signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
		});
		if (response.ok) return { configured: true, ok: true, error: null };
		return { configured: true, ok: false, error: `Webhook respondió ${response.status}` };
	} catch (error) {
		if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
			return { configured: true, ok: false, error: "El webhook no respondió a tiempo." };
		}
		const detail = error instanceof Error && error.message ? error.message.slice(0, 200) : "";
		return {
			configured: true,
			ok: false,
			error: detail ? `No se pudo contactar el webhook: ${detail}` : "No se pudo contactar el webhook.",
		};
	}
}
