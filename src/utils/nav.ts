/**
 * Navigation + formatting helpers shared by the shell and routes.
 */

export interface TaxonomyTermLike {
	slug: string;
	label: string;
	count?: number;
	description?: string;
}

export function isActivePath(currentPath: string, href: string): boolean {
	const normalize = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
	const path = normalize(currentPath);
	const target = normalize(href.split(/[?#]/)[0] || "/");
	if (target === "/") return path === "/";
	return path === target || path.startsWith(`${target}/`);
}

export function navIconFor(href: string, label = ""): string {
	const key = `${href} ${label}`.toLowerCase();
	const rules: Array<[RegExp, string]> = [
		[/^\/$|\bhome\b|\binicio\b/, "home"],
		[/legaton/, "chat"],
		[/legal-wire/, "radar"],
		[/marketplace|tienda/, "store"],
		[/\/skills|\bskills\b|\bhabilidades\b/, "sparkles"],
		[/monitoring|monitoreo/, "activity"],
		[/\/cine|\bcine\b/, "film"],
		[/\/posts|\bintelligence\b|\binteligencia\b|\bblog\b/, "newspaper"],
		[/guides|\bguías\b|\bguias\b/, "book"],
		[/api-docs|\bapi\b/, "terminal"],
		[/faq|\bpreguntas\b/, "help"],
		[/terms|términos/, "scale"],
		[/privacy|privacidad/, "lock"],
		[/transparency|transparencia/, "eye"],
		[/\babout\b|nosotros/, "info"],
		[/\/fun\b|snake/, "gamepad"],
		[/category|categories|categor/, "layers"],
	];
	for (const [pattern, icon] of rules) {
		if (pattern.test(key)) return icon;
	}
	return "chevron-right";
}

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

/** Format a date in Spanish (es-CO) without relying on server ICU locale data. */
export function formatDateEs(date: Date | null | undefined): string {
	if (!date || Number.isNaN(date.getTime())) return "";
	return `${date.getDate()} de ${ES_MONTHS[date.getMonth()]} de ${date.getFullYear()}`;
}

export function formatDateShortEs(date: Date | null | undefined): string {
	if (!date || Number.isNaN(date.getTime())) return "";
	return `${date.getDate()} ${ES_MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;
}

export function formatPriceEs(
	value: string | number | null | undefined,
	currency = "COP",
): string {
	if (value === null || value === undefined || value === "") return "";
	const num = Number(value);
	if (Number.isNaN(num)) return `${currency} ${value}`;
	return `${currency} ${new Intl.NumberFormat("es-CO").format(num)}`;
}

export function riskLabel(level: string | null | undefined): string {
	switch (level) {
		case "low":
			return "Riesgo bajo";
		case "medium":
			return "Riesgo medio";
		case "high":
			return "Riesgo alto";
		case "critical":
			return "Riesgo crítico";
		default:
			return "";
	}
}

export function riskSegments(level: string | null | undefined): number {
	switch (level) {
		case "low":
			return 1;
		case "medium":
			return 2;
		case "high":
			return 3;
		case "critical":
			return 4;
		default:
			return 0;
	}
}

export function complexityLabel(value: string | null | undefined): string {
	switch (value) {
		case "introductory":
			return "Introductoria";
		case "intermediate":
			return "Intermedia";
		case "advanced":
			return "Avanzada";
		default:
			return "";
	}
}

export function statusLabel(value: string | null | undefined): string {
	switch (value) {
		case "available":
			return "Disponible";
		case "beta":
			return "Beta";
		case "awaiting_unlock":
			return "Próximamente";
		default:
			return "";
	}
}

export function guideCategoryLabel(value: string | null | undefined): string {
	switch (value) {
		case "skills":
			return "Skills";
		case "integrations":
			return "Integraciones";
		case "prompt-engineering":
			return "Prompt engineering";
		case "legal":
			return "Legal";
		default:
			return "";
	}
}

/**
 * Normalize a positive integer page param from the URL.
 */
export function parsePageParam(raw: string | null): number {
	const n = Number(raw ?? "1");
	return Number.isInteger(n) && n >= 1 ? n : 1;
}

/**
 * Truncate a plain string to a maximum length at a word boundary.
 */
export function truncate(text: string, max = 160): string {
	const clean = text.replace(/\s+/g, " ").trim();
	if (clean.length <= max) return clean;
	const cut = clean.slice(0, max);
	const idx = cut.lastIndexOf(" ");
	return `${(idx > max * 0.6 ? cut.slice(0, idx) : cut).trimEnd()}…`;
}
