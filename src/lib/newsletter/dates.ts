import { NEWSLETTER_TIMEZONE } from "./config";

const ES_MONTHS = [
	"enero",
	"febrero",
	"marzo",
	"abril",
	"mayo",
	"junio",
	"julio",
	"agosto",
	"septiembre",
	"octubre",
	"noviembre",
	"diciembre",
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: unknown): value is string {
	if (typeof value !== "string" || !DATE_RE.test(value)) return false;
	const [year, month, day] = value.split("-").map(Number);
	if (year === undefined || month === undefined || day === undefined) return false;
	const date = new Date(Date.UTC(year, month - 1, day));
	return (
		date.getUTCFullYear() === year &&
		date.getUTCMonth() === month - 1 &&
		date.getUTCDate() === day
	);
}

/** Today's date as YYYY-MM-DD in the Europe/Berlin timezone. */
export function todayInBerlin(now: Date = new Date()): string {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: NEWSLETTER_TIMEZONE,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(now);
	const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
	return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Add (or subtract) calendar days to a YYYY-MM-DD date. */
export function addDays(date: string, days: number): string {
	const [year, month, day] = date.split("-").map(Number);
	const base = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
	base.setUTCDate(base.getUTCDate() + days);
	return base.toISOString().slice(0, 10);
}

/**
 * Rolling daily-brief window: today and the previous two days (3 days total),
 * newest first. Computed in Europe/Berlin.
 */
export function rollingBriefWindow(now: Date = new Date(), days = 3): string[] {
	const today = todayInBerlin(now);
	const window: string[] = [];
	for (let offset = 0; offset < days; offset += 1) {
		window.push(addDays(today, -offset));
	}
	return window;
}

/** True when `date` is inside the rolling 3-day window for `now`. */
export function isWithinBriefWindow(date: string, now: Date = new Date(), days = 3): boolean {
	if (!isIsoDate(date)) return false;
	return rollingBriefWindow(now, days).includes(date);
}

/** ISO 8601 week label, e.g. 2026-W51, for a calendar date. */
export function isoWeekLabel(date: string): string {
	const [year, month, day] = date.split("-").map(Number);
	const target = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
	const dayNumber = target.getUTCDay() || 7;
	target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
	const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
	const week = Math.ceil(((target.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
	return `${target.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** "19 de diciembre de 2026" for a YYYY-MM-DD date. */
export function formatDateLongEs(date: string): string {
	if (!isIsoDate(date)) return date;
	const [year, month, day] = date.split("-").map(Number);
	const monthName = ES_MONTHS[(month ?? 1) - 1] ?? "";
	return `${day} de ${monthName} de ${year}`;
}

/** "19 dic 2026" for a YYYY-MM-DD date. */
export function formatDateShortEs(date: string): string {
	if (!isIsoDate(date)) return date;
	const [year, month, day] = date.split("-").map(Number);
	const monthName = (ES_MONTHS[(month ?? 1) - 1] ?? "").slice(0, 3);
	return `${day} ${monthName} ${year}`;
}

/** Relative label for the rolling window: Hoy, Ayer, Anteayer. */
export function relativeDayLabelEs(date: string, now: Date = new Date()): string {
	const today = todayInBerlin(now);
	if (date === today) return "Hoy";
	if (date === addDays(today, -1)) return "Ayer";
	if (date === addDays(today, -2)) return "Anteayer";
	return formatDateShortEs(date);
}
