/**
 * Pure input validation shared by the newsletter endpoint and client form.
 * No secrets or server-only code may be imported here.
 */

export const NEWSLETTER_EMAIL_MAX_LENGTH = 254;

// Reasonable practical email shape: one @, a local part up to 64 chars, and a
// dotted hostname with validated labels. Reject whitespace/control characters.
const EMAIL_PATTERN =
	/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

/** Return the trimmed email when structurally valid, otherwise null. */
export function normalizeNewsletterEmail(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const email = value.trim();
	if (!email || email.length > NEWSLETTER_EMAIL_MAX_LENGTH) return null;
	if (/[\r\n\t]/.test(email)) return null;
	const atIndex = email.indexOf("@");
	if (atIndex <= 0 || atIndex !== email.lastIndexOf("@")) return null;
	if (atIndex > 64) return null;
	const localPart = email.slice(0, atIndex);
	// Local part must be dot-separated non-empty atoms: no leading/trailing dot
	// and no consecutive dots.
	if (localPart.startsWith(".") || localPart.endsWith(".") || localPart.includes("..")) {
		return null;
	}
	if (!EMAIL_PATTERN.test(email)) return null;
	return email;
}

/** Consent must be an explicit JSON boolean true, never a truthy string. */
export function hasExplicitNewsletterConsent(value: unknown): boolean {
	return value === true;
}
