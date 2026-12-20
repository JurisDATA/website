/**
 * Loads the pre-built daily brief artifacts from `daily-brief/archive/`.
 *
 * `daily-brief/build.py` writes one self-contained HTML file per day named
 * `YYYY-MM-DD <title>.html`. They are bundled as raw strings at build time so
 * the private Astro route can serve them without touching the filesystem at
 * runtime (the production Docker runtime image only ships `dist/`).
 *
 * Only the rolling 3-day window (today + previous two days, Europe/Berlin)
 * is servable. Older archive files are pruned by the builder, while the
 * `data-YYYY-MM-DD.json` files are kept for the weekly newsletter.
 */
import { rollingBriefWindow } from "./newsletter/dates";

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

/**
 * Artifact for an exact date, or — when `date` is omitted — the newest
 * available artifact inside the rolling window (today preferred, then
 * yesterday, then the day before; Europe/Berlin). Use `now` in tests.
 */
export function getDailyBriefArtifact(
	date?: string,
	now: Date = new Date(),
): { date: string; html: string } | undefined {
	if (date) {
		const html = artifactsByDate.get(date);
		return html ? { date, html } : undefined;
	}
	for (const candidate of rollingBriefWindow(now)) {
		const html = artifactsByDate.get(candidate);
		if (html) return { date: candidate, html };
	}
	return undefined;
}

/** Newest available artifact inside the rolling window (Europe/Berlin). */
export function getLatestDailyBriefArtifact(now: Date = new Date()): { date: string; html: string } | undefined {
	return getDailyBriefArtifact(undefined, now);
}
