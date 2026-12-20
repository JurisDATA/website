import path from "node:path";
import { DAILY_BRIEF_ALLOWED_USERS } from "../daily-brief-access";

export const NEWSLETTER_TIMEZONE = "Europe/Berlin";

/**
 * Default reviewers (the two team members allowed to edit/approve the
 * newsletter). Override with NEWSLETTER_REVIEWER_EMAILS (comma separated) or
 * NEWSLETTER_REVIEWER_IDS (comma separated EmDash user IDs).
 */
export const DEFAULT_REVIEWER_EMAILS: readonly string[] = [
	"mainibet@gmail.com",
	"carodrg@gmail.com",
];

export const DEFAULT_LLM_API_URL = "https://api.openai.com/v1";
export const DEFAULT_LLM_MODEL = "gpt-4o-mini";
export const DEFAULT_NEXTCLOUD_FOLDER = "JurisDATA/Boletines";
export const DEFAULT_XLSX_FILENAME = "JurisDATA_boletines.xlsx";
export const DEFAULT_APPROVED_FILENAME = "JurisDATA_boletines_aprobados.json";

function envValue(name: string): string {
	return (process.env[name] ?? "").trim();
}

function envList(name: string): string[] {
	return envValue(name)
		.split(",")
		.map((value) => value.trim())
		.filter(Boolean);
}

export function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

/** Absolute or cwd-relative directory where the JSON store and local exports live. */
export function getStoreDir(): string {
	const custom = envValue("NEWSLETTER_STORE_DIR");
	return custom ? path.resolve(custom) : path.join(process.cwd(), "data", "newsletter");
}

export function getExportsDir(): string {
	return path.join(getStoreDir(), "exports");
}

/** Reviewer emails: env override, otherwise the two default team reviewers. */
export function getReviewerEmails(): string[] {
	const fromEnv = envList("NEWSLETTER_REVIEWER_EMAILS").map(normalizeEmail);
	if (fromEnv.length > 0) return fromEnv;
	return DEFAULT_REVIEWER_EMAILS.map(normalizeEmail);
}

/**
 * Reviewer EmDash user IDs. Explicit NEWSLETTER_REVIEWER_IDS wins; otherwise
 * derive IDs from the reviewer emails using the daily-brief allowlist.
 */
export function getReviewerIds(): string[] {
	const fromEnv = envList("NEWSLETTER_REVIEWER_IDS");
	if (fromEnv.length > 0) return fromEnv;
	const emails = new Set(getReviewerEmails());
	return Object.entries(DAILY_BRIEF_ALLOWED_USERS)
		.filter(([, email]) => emails.has(normalizeEmail(email)))
		.map(([id]) => id);
}

export interface NextcloudConfig {
	url: string;
	user: string;
	password: string;
	folder: string;
	xlsxFilename: string;
	approvedFilename: string;
}

/** Env names required for Nextcloud sync, in documentation order. */
export const NEXTCLOUD_REQUIRED_ENV = [
	"NEXTCLOUD_URL",
	"NEXTCLOUD_USER",
	"NEXTCLOUD_APP_PASSWORD",
] as const;

export function getNextcloudMissingEnv(): string[] {
	return NEXTCLOUD_REQUIRED_ENV.filter((name) => !envValue(name));
}

/** Complete Nextcloud config, or null when any required variable is missing. */
export function getNextcloudConfig(): NextcloudConfig | null {
	const url = envValue("NEXTCLOUD_URL").replace(/\/+$/, "");
	const user = envValue("NEXTCLOUD_USER");
	const password = envValue("NEXTCLOUD_APP_PASSWORD");
	if (!url || !user || !password) return null;
	const folder = envValue("NEXTCLOUD_FOLDER") || DEFAULT_NEXTCLOUD_FOLDER;
	return {
		url,
		user,
		password,
		folder: folder.replace(/^\/+|\/+$/g, ""),
		xlsxFilename: envValue("NEXTCLOUD_XLSX_FILENAME") || DEFAULT_XLSX_FILENAME,
		approvedFilename: envValue("NEXTCLOUD_APPROVED_FILENAME") || DEFAULT_APPROVED_FILENAME,
	};
}

export interface LlmConfig {
	apiUrl: string;
	model: string;
	apiKey: string;
}

/** OpenAI-compatible chat-completions config. apiKey may be empty (not configured). */
export function getLlmConfig(): LlmConfig {
	const apiUrl = (envValue("NEWSLETTER_LLM_API_URL") || DEFAULT_LLM_API_URL).replace(/\/+$/, "");
	const model = envValue("NEWSLETTER_LLM_MODEL") || DEFAULT_LLM_MODEL;
	const apiKey = envValue("NEWSLETTER_LLM_API_KEY");
	return { apiUrl, model, apiKey };
}

export interface WebhookConfig {
	url: string;
	secret: string;
}

export function getWebhookConfig(): WebhookConfig | null {
	const url = envValue("NEWSLETTER_SEND_WEBHOOK_URL");
	if (!url) return null;
	return { url, secret: envValue("NEWSLETTER_WEBHOOK_SECRET") };
}

export function getNewsletterApiToken(): string | null {
	return envValue("NEWSLETTER_API_TOKEN") || null;
}

export function getCronSecret(): string | null {
	return envValue("NEWSLETTER_CRON_SECRET") || null;
}
