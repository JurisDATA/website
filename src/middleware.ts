import { defineMiddleware } from "astro:middleware";
import { isSectionEnabledPath } from "./config/sections";

/**
 * Disabled sections (see `src/config/sections.ts`) render the standard 404.
 * Content stays in EmDash so enabling a section is only a flag + CMS menu edit.
 */
export const onRequest = defineMiddleware((context, next) => {
	if (!isSectionEnabledPath(context.url.pathname)) {
		return context.rewrite("/404");
	}
	return next();
});
