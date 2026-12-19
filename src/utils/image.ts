/** Resolve an EmDash image value to an absolute URL for metadata fallbacks. */
export function contentImageUrl(image: unknown, origin: string): string | undefined {
	if (typeof image === "string" && image) {
		return image.startsWith("http") || image.startsWith("data:") ? image : `${origin}${image}`;
	}
	if (!image || typeof image !== "object") return undefined;
	const value = image as Record<string, unknown>;
	if (typeof value.src === "string" && value.src) {
		return value.src.startsWith("http") || value.src.startsWith("data:")
			? value.src
			: `${origin}${value.src}`;
	}
	const meta = value.meta as Record<string, unknown> | undefined;
	const storageKey =
		(typeof meta?.storageKey === "string" ? meta.storageKey : undefined) ||
		(typeof value.id === "string" ? value.id : undefined);
	return storageKey ? `${origin}/_emdash/api/media/file/${storageKey}` : undefined;
}
