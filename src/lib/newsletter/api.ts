/**
 * Pure request handler for the public newsletter subscription endpoint.
 *
 * Calls Acumbamail's addSubscriber API server-side with double opt-in enabled.
 * No local subscriber database or CMS/schema change is involved. Tokens,
 * subscriber emails, and raw upstream responses are never returned or logged.
 *
 * Accepts JSON (progressive enhancement / client JS) and, as a no-JS fallback,
 * application/x-www-form-urlencoded native form POSTs (returns a small HTML
 * confirmation/error page). Never relies on GET for subscriber data.
 */
import {
	ACUMBAMAIL_DEFAULT_TIMEOUT_MS,
	buildAddSubscriberUrl,
	getNewsletterConfig,
	type NewsletterConfig,
} from "./config.ts";
import { createMemoryRateLimiter, type RateLimiter } from "./rate-limit.ts";
import {
	hasExplicitNewsletterConsent,
	normalizeNewsletterEmail,
} from "./validation.ts";

export const NEWSLETTER_MAX_BODY_BYTES = 4096;
export const NEWSLETTER_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
export const NEWSLETTER_RATE_LIMIT_PER_IP = 5;
export const NEWSLETTER_RATE_LIMIT_GLOBAL = 200;

const CLIENT_IP_MAX_LENGTH = 64;

export type NewsletterLogError = (event: string, meta?: Record<string, unknown>) => void;

export interface NewsletterDeps {
	config?: NewsletterConfig;
	fetchImpl?: typeof fetch;
	now?: () => number;
	rateLimiter?: RateLimiter;
	requestTimeoutMs?: number;
	logError?: NewsletterLogError;
}

const defaultRateLimiter = createMemoryRateLimiter({
	windowMs: NEWSLETTER_RATE_LIMIT_WINDOW_MS,
	maxPerKey: NEWSLETTER_RATE_LIMIT_PER_IP,
	maxGlobal: NEWSLETTER_RATE_LIMIT_GLOBAL,
});

function defaultLogError(event: string, meta: Record<string, unknown> = {}): void {
	// Safe metadata only: never log emails, tokens, or upstream bodies.
	console.error(`[newsletter] ${event}`, meta);
}

function jsonResponse(
	data: unknown,
	status = 200,
	extraHeaders: Record<string, string> = {},
): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": "no-store",
			"X-Content-Type-Options": "nosniff",
			"Referrer-Policy": "no-referrer",
			...extraHeaders,
		},
	});
}

function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

function htmlPageResponse(
	status: number,
	title: string,
	message: string,
	extraHeaders: Record<string, string> = {},
): Response {
	const safeTitle = escapeHtml(title);
	const safeMessage = escapeHtml(message);
	const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${safeTitle} — JurisDATA</title>
<style>
body { margin: 0; padding: 2rem 1rem; background: #1c1b40; color: #f1f2f4; font-family: Poppins, system-ui, sans-serif; line-height: 1.6; }
main { max-width: 36rem; margin: 0 auto; }
h1 { font-size: 1.6rem; line-height: 1.2; }
a { color: #34dca2; }
</style>
</head>
<body>
<main>
<h1>${safeTitle}</h1>
<p>${safeMessage}</p>
<p><a href="/legal-wire">Volver a Legal Wire</a></p>
</main>
</body>
</html>`;
	return new Response(html, {
		status,
		headers: {
			"Content-Type": "text/html; charset=utf-8",
			"Cache-Control": "no-store",
			"X-Content-Type-Options": "nosniff",
			"Referrer-Policy": "no-referrer",
			"Content-Security-Policy":
				"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
			...extraHeaders,
		},
	});
}

type NewsletterResponseMode = "json" | "form";

const FORM_ERROR_COPY: Record<string, { title: string; message: string }> = {
	invalid_email: {
		title: "Revisa tu correo electrónico",
		message: "Introduce un correo electrónico válido.",
	},
	consent_required: {
		title: "Falta el consentimiento",
		message: "Debes aceptar el consentimiento para suscribirte.",
	},
	invalid_input: {
		title: "Revisa el formulario",
		message: "Revisa los datos del formulario e inténtalo de nuevo.",
	},
	invalid_json: {
		title: "Revisa el formulario",
		message: "Revisa los datos del formulario e inténtalo de nuevo.",
	},
	invalid_body: {
		title: "Revisa el formulario",
		message: "Revisa los datos del formulario e inténtalo de nuevo.",
	},
	payload_too_large: {
		title: "Solicitud demasiado grande",
		message: "Revisa los datos del formulario e inténtalo de nuevo.",
	},
	rate_limited: {
		title: "Demasiados intentos",
		message: "Inténtalo de nuevo más tarde.",
	},
	service_unavailable: {
		title: "No pudimos procesar tu suscripción",
		message: "Inténtalo de nuevo más tarde.",
	},
};

function errorResponse(
	mode: NewsletterResponseMode,
	error: string,
	status: number,
	extraHeaders: Record<string, string> = {},
): Response {
	if (mode === "form") {
		const copy = FORM_ERROR_COPY[error] ?? FORM_ERROR_COPY.service_unavailable;
		return htmlPageResponse(status, copy.title, copy.message, extraHeaders);
	}
	return jsonResponse({ ok: false, error }, status, extraHeaders);
}

function successResponse(mode: NewsletterResponseMode): Response {
	if (mode === "form") {
		return htmlPageResponse(
			200,
			"Revisa tu correo",
			"Revisa tu correo y confirma tu suscripción.",
		);
	}
	// Double opt-in: accepted for processing, not active until confirmation.
	return jsonResponse({ ok: true, status: "accepted" }, 200);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSameOrigin(request: Request, url: URL): boolean {
	const origin = request.headers.get("origin");
	if (!origin) return true;
	let parsed: URL;
	try {
		parsed = new URL(origin);
	} catch {
		return false;
	}
	// Astro's Node adapter falls back to an internal localhost URL when no
	// security.allowedDomains is configured, so compare against the public
	// Host/forwarded headers when present (production sits behind nginx).
	const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
	const host = forwardedHost || request.headers.get("host")?.trim() || url.host;
	const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
	const expectedProtocol =
		forwardedProto === "http" || forwardedProto === "https" ? `${forwardedProto}:` : url.protocol;
	return parsed.protocol === expectedProtocol && parsed.host.toLowerCase() === host.toLowerCase();
}

function clientIp(request: Request): string {
	// nginx overwrites X-Real-IP with $remote_addr, so prefer it over the
	// client-appendable X-Forwarded-For chain.
	const realIp = request.headers.get("x-real-ip")?.trim();
	if (realIp) return realIp.slice(0, CLIENT_IP_MAX_LENGTH);
	const forwarded = request.headers.get("x-forwarded-for");
	if (forwarded) {
		const first = forwarded.split(",")[0]?.trim();
		if (first) return first.slice(0, CLIENT_IP_MAX_LENGTH);
	}
	return "unknown";
}

async function readLimitedBody(
	request: Request,
	maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; reason: "too_large" | "unreadable" }> {
	const contentLength = request.headers.get("content-length");
	if (contentLength !== null) {
		const length = Number(contentLength);
		if (!Number.isFinite(length) || length > maxBytes) {
			return { ok: false, reason: "too_large" };
		}
	}
	if (!request.body) return { ok: true, text: "" };

	const reader = request.body.getReader();
	const decoder = new TextDecoder();
	let totalBytes = 0;
	let text = "";
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!value) continue;
			totalBytes += value.byteLength;
			if (totalBytes > maxBytes) {
				try {
					await reader.cancel();
				} catch {
					// Ignore cancellation errors; the size limit is already exceeded.
				}
				return { ok: false, reason: "too_large" };
			}
			text += decoder.decode(value, { stream: true });
		}
		text += decoder.decode();
		return { ok: true, text };
	} catch {
		return { ok: false, reason: "unreadable" };
	}
}

function requestResponseMode(request: Request): NewsletterResponseMode | null {
	const raw = request.headers.get("content-type") ?? "";
	const mediaType = raw.split(";")[0]?.trim().toLowerCase();
	if (mediaType === "application/json") return "json";
	if (mediaType === "application/x-www-form-urlencoded") return "form";
	return null;
}

async function cancelUpstreamBody(response: Response): Promise<void> {
	try {
		await response.body?.cancel();
	} catch {
		// The status is all we need; ignore body-cancellation errors.
	}
}

export async function handleNewsletterSubscription(
	request: Request,
	url: URL = new URL(request.url),
	deps: NewsletterDeps = {},
): Promise<Response> {
	const logError = deps.logError ?? defaultLogError;

	if (request.method !== "POST") {
		return jsonResponse({ ok: false, error: "method_not_allowed" }, 405, { Allow: "POST" });
	}
	if (!isSameOrigin(request, url)) {
		return jsonResponse({ ok: false, error: "forbidden" }, 403);
	}
	const mode = requestResponseMode(request);
	if (!mode) {
		return jsonResponse({ ok: false, error: "unsupported_media_type" }, 415);
	}

	const declaredLength = request.headers.get("content-length");
	if (declaredLength !== null) {
		const length = Number(declaredLength);
		if (!Number.isFinite(length) || length > NEWSLETTER_MAX_BODY_BYTES) {
			return errorResponse(mode, "payload_too_large", 413);
		}
	}

	const nowMs = (deps.now ?? Date.now)();
	const limiter = deps.rateLimiter ?? defaultRateLimiter;
	const limit = limiter.check(clientIp(request), nowMs);
	if (!limit.allowed) {
		return errorResponse(mode, "rate_limited", 429, {
			"Retry-After": String(limit.retryAfterSeconds),
		});
	}

	const bodyResult = await readLimitedBody(request, NEWSLETTER_MAX_BODY_BYTES);
	if (!bodyResult.ok) {
		if (bodyResult.reason === "too_large") {
			return errorResponse(mode, "payload_too_large", 413);
		}
		return errorResponse(mode, "invalid_body", 400);
	}

	let emailValue: unknown;
	let consentValue: unknown;
	let honeypot: string;
	if (mode === "form") {
		const params = new URLSearchParams(bodyResult.text);
		emailValue = params.get("email");
		// Native checkbox posts its value ("yes") only when checked.
		consentValue = params.get("consent") === "yes";
		honeypot = params.get("company_website")?.trim() ?? "";
	} else {
		let body: unknown;
		try {
			body = JSON.parse(bodyResult.text);
		} catch {
			return errorResponse(mode, "invalid_json", 400);
		}
		if (!isRecord(body)) {
			return errorResponse(mode, "invalid_input", 400);
		}
		emailValue = body.email;
		consentValue = body.consent;
		honeypot = typeof body.company_website === "string" ? body.company_website.trim() : "";
	}

	// Honeypot: silently accept bots without calling Acumbamail or revealing anything.
	if (honeypot) {
		return successResponse(mode);
	}

	const email = normalizeNewsletterEmail(emailValue);
	if (!email) {
		return errorResponse(mode, "invalid_email", 400);
	}
	if (!hasExplicitNewsletterConsent(consentValue)) {
		return errorResponse(mode, "consent_required", 400);
	}

	const config = deps.config ?? getNewsletterConfig();
	if (!config.configured || !config.authToken || !config.listId || !config.apiBaseUrl) {
		logError("newsletter_config_missing", {});
		return errorResponse(mode, "service_unavailable", 503);
	}

	const form = new URLSearchParams();
	form.set("auth_token", config.authToken);
	form.set("list_id", config.listId);
	form.set("merge_fields[email]", email);
	form.set("double_optin", "1");
	form.set("update_subscriber", "1");
	form.set("response_type", "json");

	const controller = new AbortController();
	const timeoutMs = deps.requestTimeoutMs ?? ACUMBAMAIL_DEFAULT_TIMEOUT_MS;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeoutPromise = new Promise<never>((_, reject) => {
		timer = setTimeout(() => {
			controller.abort();
			reject(new Error("newsletter_timeout"));
		}, timeoutMs);
	});

	try {
		const fetchImpl = deps.fetchImpl ?? (globalThis.fetch.bind(globalThis) as typeof fetch);
		const response = await Promise.race([
			fetchImpl(buildAddSubscriberUrl(config.apiBaseUrl), {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Accept: "application/json",
				},
				body: form.toString(),
				signal: controller.signal,
			}),
			timeoutPromise,
		]);
		const upstreamStatus = response.status;
		// Release the upstream body on every branch so undici can reuse the
		// socket/connection instead of holding it until GC.
		await cancelUpstreamBody(response);

		if (upstreamStatus === 200 || upstreamStatus === 201) {
			return successResponse(mode);
		}
		if (upstreamStatus === 400) {
			return errorResponse(mode, "invalid_input", 400);
		}
		if (upstreamStatus === 429) {
			return errorResponse(mode, "rate_limited", 429, { "Retry-After": "60" });
		}
		if (upstreamStatus === 401) {
			logError("newsletter_upstream_auth_failed", { status: upstreamStatus });
			return errorResponse(mode, "service_unavailable", 503);
		}
		logError("newsletter_upstream_error", { status: upstreamStatus });
		return errorResponse(mode, "service_unavailable", 503);
	} catch {
		logError(
			controller.signal.aborted
				? "newsletter_upstream_timeout"
				: "newsletter_upstream_network_error",
			{},
		);
		return errorResponse(mode, "service_unavailable", 503);
	} finally {
		if (timer !== undefined) clearTimeout(timer);
	}
}
