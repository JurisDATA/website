/**
 * Log backend failures before falling back to an empty/optional value.
 * Missing CMS entries return null without throwing; this helper is for
 * unexpected database/runtime errors only.
 */
export function backendFallback<T>(
	operation: string,
	fallback: T,
): (error: unknown) => T {
	return (error: unknown): T => {
		console.error(`[jurisdata] backend fallback (${operation})`, error);
		return fallback;
	};
}
