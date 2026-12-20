/**
 * Builds the Spanish plain-text material sent to the LLM from the human
 * highlights and the full news items in the bundled daily brief data.
 *
 * Highlights are grouped by news item (briefDate + url); distinct news items
 * are numbered and never merged. Missing brief data falls back to the
 * highlight's own snapshot fields.
 */

import { findBriefItem } from "./brief-data";
import type { Highlight } from "./types";

interface HighlightGroup {
	briefDate: string;
	url: string;
	highlights: Highlight[];
}

function uniqueFragments(highlights: Highlight[]): Highlight[] {
	const seen = new Set<string>();
	const result: Highlight[] = [];
	for (const highlight of highlights) {
		const key = highlight.highlightedText.replace(/\s+/g, " ").trim().toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		result.push(highlight);
	}
	return result;
}

function formatHighlightLines(highlights: Highlight[]): string {
	const fragments = uniqueFragments(highlights);
	return fragments
		.map((highlight) => {
			const text = highlight.highlightedText.trim();
			return `Fragmento resaltado por el editor: "${text}"`;
		})
		.join("\n");
}

export function buildMaterial(highlights: Highlight[]): string {
	if (highlights.length === 0) return "";

	const groups: HighlightGroup[] = [];
	const byKey = new Map<string, HighlightGroup>();
	for (const highlight of highlights) {
		const key = `${highlight.briefDate}\u0000${highlight.url}`;
		let group = byKey.get(key);
		if (!group) {
			group = { briefDate: highlight.briefDate, url: highlight.url, highlights: [] };
			byKey.set(key, group);
			groups.push(group);
		}
		group.highlights.push(highlight);
	}

	const blocks: string[] = [];
	groups.forEach((group, index) => {
		const located = findBriefItem(group.briefDate, group.url);
		const fallback = group.highlights[0]!;
		const lines: string[] = [];
		lines.push(`NOTICIA ${index + 1}`);
		lines.push(`Fecha del resumen diario: ${group.briefDate}`);

		if (located) {
			const sectionLabel = located.sectionLabel || fallback.sectionLabel;
			const item = located.item;
			lines.push(`Sección: ${sectionLabel}`);
			lines.push(`Título: ${item.title}`);
			lines.push(`Fecha de la noticia: ${item.date}`);
			lines.push(`Fuente: ${item.source}`);
			lines.push(`URL: ${item.url}`);
			if (item.where && item.where.trim().length > 0) lines.push(`Ubicación: ${item.where.trim()}`);
			lines.push("Cuerpo:");
			for (const paragraph of item.body ?? []) {
				if (paragraph && paragraph.trim().length > 0) {
					lines.push(paragraph.trim());
					lines.push("");
				}
			}
			lines.push(formatHighlightLines(group.highlights));
		} else {
			lines.push(`Sección: ${fallback.sectionLabel || fallback.section}`);
			lines.push(`Título: ${fallback.newsTitle}`);
			lines.push(`Fecha de la noticia: ${fallback.newsDate}`);
			lines.push(`Fuente: ${fallback.source}`);
			lines.push(`URL: ${fallback.url}`);
			if (fallback.context && fallback.context.trim().length > 0) {
				lines.push("Contexto:");
				lines.push(fallback.context.trim());
			}
			lines.push(formatHighlightLines(group.highlights));
		}
		blocks.push(lines.join("\n").trim());
	});

	return blocks.join("\n\n");
}
