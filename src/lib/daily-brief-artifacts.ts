/**
 * Loads the pre-built daily brief artifacts from `daily-brief/archive/`.
 *
 * `daily-brief/build.py` writes one self-contained HTML file per day named
 * `YYYY-MM-DD <title>.html`. They are bundled as raw strings at build time so
 * the private Astro route can serve them without touching the filesystem at
 * runtime (the production Docker runtime image only ships `dist/`).
 */
type RawArtifact = string;

const rawArtifacts = import.meta.glob("/daily-brief/archive/*.html", {
	eager: true,
	query: "?raw",
	import: "default",
}) as Record<string, RawArtifact>;

const DATE_IN_FILENAME = /(\d{4}-\d{2}-\d{2})[^/]*\.html$/;

const artifactsByDate: Map<string, RawArtifact> = (() => {
	const map = new Map<string, RawArtifact>();
	for (const [path, contents] of Object.entries(rawArtifacts)) {
		const match = DATE_IN_FILENAME.exec(path);
		if (match && typeof contents === "string") {
			map.set(match[1], contents);
		}
	}
	return map;
})();

export const DAILY_BRIEF_DATES: string[] = [...artifactsByDate.keys()].sort();

export function getDailyBriefArtifact(date?: string): { date: string; html: string } | undefined {
	if (date) {
		const html = artifactsByDate.get(date);
		return html ? { date, html } : undefined;
	}
	const latest = DAILY_BRIEF_DATES.at(-1);
	if (!latest) return undefined;
	const html = artifactsByDate.get(latest);
	return html ? { date: latest, html } : undefined;
}
