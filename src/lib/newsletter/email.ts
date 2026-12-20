import { formatDateLongEs } from "./dates";
import type { Newsletter, Pildora } from "./types";

/**
 * Email-ready export of a newsletter.
 *
 * `html` is a self-contained email (inline styles, table layout, no external
 * assets or scripts) suitable for the Acumbamail `createCampaign` `content`
 * parameter. `text` is the plain-text version for previews and fallbacks.
 * Only approved/sent newsletters are exported; drafts never reach Nextcloud.
 */

export interface NewsletterEmail {
	/** Acumbamail `name` parameter (internal campaign name). */
	campaignName: string;
	/** Acumbamail `subject` parameter. */
	subject: string;
	/** Full HTML email (Acumbamail `content` parameter). */
	html: string;
	/** Plain-text version. */
	text: string;
	htmlFilename: string;
	textFilename: string;
}

export interface AcumbamailPayload {
	/** Acumbamail `name` parameter. */
	name: string;
	/** Acumbamail `subject` parameter. */
	subject: string;
	/** Acumbamail `content` parameter: full HTML email. */
	content: string;
	/** Plain-text version for previews/fallbacks. */
	text: string;
}

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

function safeFilenameDate(date: string): string {
	if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
	const sanitized = date.replace(/[^0-9A-Za-z_-]+/g, "-").replace(/^-+|-+$/g, "");
	return sanitized || "sin-fecha";
}

function pildoraRowsHtml(pildoras: Pildora[]): string {
	if (pildoras.length === 0) {
		return `<tr><td style="padding:24px 0 0 0;"><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1c1b40;">Este boletín no tiene píldoras.</p></td></tr>`;
	}
	return pildoras
		.map((pildora, index) => {
			const body = escapeHtml(pildora.body).replace(/\r?\n/g, "<br>");
			const row = `<tr>
<td style="padding:${index === 0 ? "16px" : "24px"} 0 0 0;">
<p style="margin:0 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.4;letter-spacing:1.5px;text-transform:uppercase;color:#096a57;font-weight:bold;">Píldora ${index + 1}</p>
<h2 style="margin:0 0 10px 0;font-family:Arial,Helvetica,sans-serif;font-size:20px;line-height:1.3;color:#1c1b40;font-weight:bold;">${escapeHtml(pildora.title)}</h2>
<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1c1b40;">${body}</p>
</td>
</tr>`;
			if (index === pildoras.length - 1) return row;
			return `${row}\n<tr><td style="padding:24px 0 0 0;"><hr style="margin:0;border:0;border-top:1px solid #e3e5ea;"></td></tr>`;
		})
		.join("\n");
}

function renderEmailHtml(newsletter: Newsletter, subject: string, dateLabel: string): string {
	const pildorasHtml = pildoraRowsHtml(newsletter.pildoras);
	const safeDate = escapeHtml(dateLabel);
	const safeSubject = escapeHtml(subject);
	return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${safeSubject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f2f4;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#f1f2f4;padding:24px 12px;">
<tr>
<td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:12px;border:1px solid #e3e5ea;font-family:Arial,Helvetica,sans-serif;color:#1c1b40;">
<tr>
<td style="background-color:#096a57;border-radius:12px 12px 0 0;padding:28px 32px;">
<p style="margin:0 0 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;letter-spacing:2px;text-transform:uppercase;color:#d4f0e9;font-weight:bold;">JurisDATA // Boletín semanal</p>
<h1 style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:28px;line-height:1.2;color:#ffffff;font-weight:bold;">Boletín semanal</h1>
<p style="margin:8px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#d4f0e9;">${safeDate}</p>
</td>
</tr>
<tr>
<td style="padding:8px 32px 28px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">
${pildorasHtml}
</table>
</td>
</tr>
<tr>
<td style="background-color:#f7f8fa;border-top:1px solid #e3e5ea;border-radius:0 0 12px 12px;padding:18px 32px;">
<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#5b5b70;">JurisDATA · Boletín semanal · ${safeDate}<br><a href="https://jurisdata.me" style="color:#096a57;text-decoration:none;">jurisdata.me</a></p>
</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>
`;
}

function renderEmailText(newsletter: Newsletter, dateLabel: string): string {
	const blocks = newsletter.pildoras.map((pildora, index) => {
		const title = pildora.title.trim();
		const body = pildora.body.trim();
		return `PÍLDORA ${index + 1}\n${title}\n${body}`;
	});
	const body = blocks.length > 0 ? blocks.join("\n\n---\n\n") : "Este boletín no tiene píldoras.";
	return `JURISDATA // BOLETÍN SEMANAL
Boletín semanal · ${dateLabel}

${body}

---
JurisDATA · Boletín semanal
https://jurisdata.me
`;
}

export function buildNewsletterEmail(newsletter: Newsletter): NewsletterEmail {
	const dateLabel = formatDateLongEs(newsletter.newsletterDate);
	const subject = `JurisDATA · Boletín semanal · ${dateLabel}`;
	const campaignName = `JurisDATA · Boletín semanal · ${newsletter.newsletterDate}`;
	const datePart = safeFilenameDate(newsletter.newsletterDate);
	return {
		campaignName,
		subject,
		html: renderEmailHtml(newsletter, subject, dateLabel),
		text: renderEmailText(newsletter, dateLabel),
		htmlFilename: `boletin_${datePart}.html`,
		textFilename: `boletin_${datePart}.txt`,
	};
}

/** Acumbamail-ready payload for one newsletter (createCampaign name/subject/content). */
export function buildAcumbamailPayload(newsletter: Newsletter): AcumbamailPayload {
	const email = buildNewsletterEmail(newsletter);
	return {
		name: email.campaignName,
		subject: email.subject,
		content: email.html,
		text: email.text,
	};
}
