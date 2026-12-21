/**
 * Browser-side newsletter form handling.
 *
 * Only calls the same-origin /api/newsletter endpoint. The browser never
 * contacts Acumbamail or receives its credentials.
 */
import { normalizeNewsletterEmail } from "./validation.ts";

const NEWSLETTER_ENDPOINT = "/api/newsletter";
const CLIENT_TIMEOUT_MS = 12000;
const SUCCESS_MESSAGE = "Revisa tu correo y confirma tu suscripción.";
const PENDING_MESSAGE = "Enviando solicitud…";
const INVALID_EMAIL_MESSAGE = "Introduce un correo electrónico válido.";
const CONSENT_MESSAGE = "Debes aceptar el consentimiento para suscribirte.";
const RATE_LIMITED_MESSAGE = "Demasiados intentos. Inténtalo de nuevo más tarde.";
const INVALID_INPUT_MESSAGE = "Revisa los datos del formulario e inténtalo de nuevo.";
const GENERIC_ERROR_MESSAGE =
	"No pudimos procesar tu suscripción. Inténtalo de nuevo más tarde.";

type FormStatusState = "pending" | "success" | "error";

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function statusElement(form: HTMLFormElement): HTMLElement | null {
	return form.querySelector<HTMLElement>("[data-newsletter-status]");
}

function setStatus(form: HTMLFormElement, message: string, state: FormStatusState): void {
	const status = statusElement(form);
	if (!status) return;
	status.textContent = message;
	status.dataset.state = state;
}

function markInvalid(
	input: HTMLInputElement | null | undefined,
	invalid: boolean,
): void {
	if (!input) return;
	if (invalid) {
		input.setAttribute("aria-invalid", "true");
		const status = input.form?.querySelector<HTMLElement>("[data-newsletter-status]");
		if (status?.id) input.setAttribute("aria-errormessage", status.id);
	} else {
		input.removeAttribute("aria-invalid");
		input.removeAttribute("aria-errormessage");
	}
}

function messageForError(code: string): string {
	switch (code) {
		case "invalid_email":
			return INVALID_EMAIL_MESSAGE;
		case "consent_required":
			return CONSENT_MESSAGE;
		case "rate_limited":
			return RATE_LIMITED_MESSAGE;
		case "invalid_input":
		case "invalid_json":
		case "invalid_body":
		case "payload_too_large":
			return INVALID_INPUT_MESSAGE;
		default:
			return GENERIC_ERROR_MESSAGE;
	}
}

async function submitNewsletterForm(
	form: HTMLFormElement,
	state: { submitting: boolean },
): Promise<void> {
	if (state.submitting) return;
	const emailInput = form.querySelector<HTMLInputElement>('input[name="email"]');
	const consentInput = form.querySelector<HTMLInputElement>('input[name="consent"]');
	const honeypotInput = form.querySelector<HTMLInputElement>('input[name="company_website"]');
	const submitButton = form.querySelector<HTMLButtonElement>("[data-newsletter-submit]");

	const email = normalizeNewsletterEmail(emailInput?.value ?? "");
	if (!email) {
		markInvalid(emailInput, true);
		markInvalid(consentInput, false);
		setStatus(form, INVALID_EMAIL_MESSAGE, "error");
		emailInput?.focus();
		return;
	}
	markInvalid(emailInput, false);
	if (!consentInput?.checked) {
		markInvalid(consentInput, true);
		setStatus(form, CONSENT_MESSAGE, "error");
		consentInput?.focus();
		return;
	}
	markInvalid(consentInput, false);

	const originalButtonLabel = submitButton?.textContent ?? "Suscribirme";
	state.submitting = true;
	form.setAttribute("aria-busy", "true");
	if (emailInput) emailInput.disabled = true;
	if (consentInput) consentInput.disabled = true;
	if (submitButton) {
		submitButton.disabled = true;
		submitButton.textContent = "Enviando…";
	}
	setStatus(form, PENDING_MESSAGE, "pending");

	const controller = new AbortController();
	const timeout = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
	let focusTarget: HTMLInputElement | null = null;
	try {
		const response = await fetch(NEWSLETTER_ENDPOINT, {
			method: "POST",
			credentials: "same-origin",
			headers: {
				"Content-Type": "application/json",
				Accept: "application/json",
			},
			body: JSON.stringify({
				email,
				consent: consentInput?.checked === true,
				company_website: honeypotInput?.value ?? "",
			}),
			signal: controller.signal,
		});
		let payload: unknown = null;
		try {
			payload = await response.json();
		} catch {
			payload = null;
		}
		if (response.ok && isRecord(payload) && payload.ok === true) {
			form.reset();
			setStatus(form, SUCCESS_MESSAGE, "success");
			return;
		}
		const code =
			isRecord(payload) && typeof payload.error === "string" ? payload.error : "";
		setStatus(form, messageForError(code), "error");
		if (code === "invalid_email" && emailInput) {
			markInvalid(emailInput, true);
			focusTarget = emailInput;
		} else if (code === "consent_required" && consentInput) {
			markInvalid(consentInput, true);
			focusTarget = consentInput;
		}
	} catch {
		setStatus(form, GENERIC_ERROR_MESSAGE, "error");
	} finally {
		window.clearTimeout(timeout);
		state.submitting = false;
		form.removeAttribute("aria-busy");
		if (emailInput) emailInput.disabled = false;
		if (consentInput) consentInput.disabled = false;
		if (submitButton) {
			submitButton.disabled = false;
			submitButton.textContent = originalButtonLabel;
		}
		// Focus must happen after disabled controls are re-enabled.
		focusTarget?.focus();
	}
}

function initNewsletterForm(form: HTMLFormElement): void {
	if (form.dataset.newsletterBound === "true") return;
	form.dataset.newsletterBound = "true";
	// Native validation remains active without JS; JS supplies localized messages.
	form.noValidate = true;
	const state = { submitting: false };

	form.addEventListener("submit", (event) => {
		event.preventDefault();
		void submitNewsletterForm(form, state);
	});

	const emailInput = form.querySelector<HTMLInputElement>('input[name="email"]');
	const consentInput = form.querySelector<HTMLInputElement>('input[name="consent"]');
	emailInput?.addEventListener("input", () => markInvalid(emailInput, false));
	consentInput?.addEventListener("change", () => markInvalid(consentInput, false));
}

export function initNewsletterForms(root: ParentNode = document): void {
	root.querySelectorAll<HTMLFormElement>("[data-newsletter-form]").forEach(initNewsletterForm);
}
