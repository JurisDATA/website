/**
 * Central registry for public sections.
 *
 * Menus stay CMS-managed (`getMenu("primary")` / `getMenu("footer")` and
 * `seed/seed.json`); this registry only gates what code owns:
 * - route guards (`src/middleware.ts`),
 * - site-search collections and labels,
 * - code-owned links and home modules.
 *
 * To re-enable a hidden section, set `enabled: true` here and add its menu
 * items in the CMS. Content and routes stay in EmDash untouched.
 */

export type SectionId =
	| "posts"
	| "pages"
	| "faq"
	| "guides"
	| "about"
	| "terms"
	| "privacy"
	| "apiDocs"
	| "transparency"
	| "fun"
	| "legalWire"
	| "legaton"
	| "skills"
	| "monitoring"
	| "cine"
	| "marketplace"
	| "search";

export interface SearchCollectionConfig {
	/** EmDash collection name passed to `search()`. */
	collection: string;
	/** Chip label shown on each search result. */
	label: string;
	/** Noun used in the search page description. */
	descriptionLabel: string;
}

export interface SectionConfig {
	/** Public routes, links and search collections are active. */
	enabled: boolean;
	/** URL prefixes owned by this section. */
	paths: readonly string[];
	/** Search collections contributed while the section is enabled. */
	search?: readonly SearchCollectionConfig[];
}

export const SECTIONS: Record<SectionId, SectionConfig> = {
	posts: {
		enabled: true,
		paths: ["/posts", "/category", "/tag"],
		search: [{ collection: "posts", label: "Artículo", descriptionLabel: "artículos" }],
	},
	pages: {
		enabled: true,
		paths: ["/pages"],
		search: [{ collection: "pages", label: "Página", descriptionLabel: "páginas" }],
	},
	faq: {
		enabled: true,
		paths: ["/faq"],
		search: [
			{ collection: "faqs", label: "FAQ", descriptionLabel: "preguntas frecuentes" },
		],
	},
	guides: { enabled: true, paths: ["/guides"] },
	about: { enabled: true, paths: ["/about"] },
	terms: { enabled: true, paths: ["/terms"] },
	privacy: { enabled: true, paths: ["/privacy"] },
	apiDocs: { enabled: true, paths: ["/api-docs"] },
	transparency: { enabled: true, paths: ["/transparency"] },
	fun: { enabled: true, paths: ["/fun"] },
	legalWire: { enabled: true, paths: ["/legal-wire"] },
	marketplace: {
		enabled: true,
		paths: ["/marketplace", "/products"],
		search: [{ collection: "products", label: "Protocolo", descriptionLabel: "protocolos" }],
	},
	// The post sidebar's search widget submits here.
	search: { enabled: true, paths: ["/search"] },

	// Hidden for now: content stays in EmDash; routes, links and search are gated.
	legaton: { enabled: false, paths: ["/legaton"] },
	skills: {
		enabled: false,
		paths: ["/skills"],
		search: [{ collection: "skills", label: "Skill", descriptionLabel: "skills" }],
	},
	monitoring: {
		enabled: false,
		paths: ["/monitoring"],
		search: [{ collection: "news", label: "Monitoreo", descriptionLabel: "monitoreo" }],
	},
	cine: {
		enabled: false,
		paths: ["/cine"],
		search: [{ collection: "cinema_reviews", label: "Cine", descriptionLabel: "cine" }],
	},
};

/** Code-owned home modules mapped to the section that enables them. */
export const HOME_MODULES: Record<"blogs", SectionId> = {
	blogs: "posts",
};

export function isSectionEnabled(sectionId: SectionId): boolean {
	return SECTIONS[sectionId].enabled;
}

export function isHomeModuleEnabled(moduleId: keyof typeof HOME_MODULES): boolean {
	return isSectionEnabled(HOME_MODULES[moduleId]);
}

function normalizePathname(pathname: string): string {
	const path = (pathname || "/").split(/[?#]/)[0] || "/";
	return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

/**
 * Returns false when `path` belongs to a disabled section. Non-path values
 * (external URLs, mailto, anchors) pass through.
 */
export function isSectionEnabledPath(path: string): boolean {
	const pathname = normalizePathname(path);
	for (const section of Object.values(SECTIONS)) {
		if (
			section.paths.some(
				(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
			)
		) {
			return section.enabled;
		}
	}
	return true;
}

/** Search collections contributed by enabled sections, in registry order. */
export function enabledSearchCollections(): SearchCollectionConfig[] {
	return Object.values(SECTIONS).flatMap((section) =>
		section.enabled ? [...(section.search ?? [])] : [],
	);
}
