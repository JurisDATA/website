/**
 * Parser for the master prompt's output format:
 *
 *   Píldora 1
 *   Título
 *   Cuerpo (una o varias líneas)
 *   ---
 *   Píldora 2
 *   ...
 *
 * Tolerates optional markdown, "Pildora" without accent, missing separators,
 * blank lines between title and body, leading/trailing prose, and outputs with
 * no "Píldora N" markers at all (treated as a single píldora).
 */

import { newId } from "./store";
import type { Pildora } from "./types";

const MAX_TITLE_LENGTH = 300;
const MAX_BODY_LENGTH = 4000;

const MARKER_RE =
	/^\s*(?:#{1,6}\s*)?(?:[-*+]\s+)?(?:>\s*)?[*_]{0,2}\s*p[ií]ldora\s*(\d+)\s*[*_]{0,2}\s*(.*)$/i;

const SEPARATOR_RE = /^\s*(?:(?:[-*_]\s*){3,}|—{3,})\s*$/;
const FENCE_RE = /^\s*```[a-zA-Z0-9_-]*\s*$/;

function isNoiseLine(line: string): boolean {
	return SEPARATOR_RE.test(line) || FENCE_RE.test(line);
}

/** Remove wrapping markdown emphasis and surrounding quote/bracket pairs. */
function stripWrapping(value: string): string {
	let text = value.trim();
	const pairs: Array<[string, string]> = [
		["**", "**"],
		["__", "__"],
		["*", "*"],
		["_", "_"],
		["`", "`"],
		['"', '"'],
		["'", "'"],
		["“", "”"],
		["«", "»"],
		["[", "]"],
		["(", ")"],
	];
	let changed = true;
	while (changed && text.length >= 2) {
		changed = false;
		for (const [open, close] of pairs) {
			if (text.startsWith(open) && text.endsWith(close) && text.length > open.length + close.length - 1) {
				const inner = text.slice(open.length, text.length - close.length).trim();
				if (inner.length > 0) {
					text = inner;
					changed = true;
					break;
				}
			}
		}
	}
	return text.trim();
}

function cleanTitle(raw: string): string {
	let text = raw.trim();
	text = text.replace(/^#{1,6}\s*/, "");
	text = text.replace(/^[-*+]\s+/, "");
	text = text.replace(/^>\s*/, "");
	text = stripWrapping(text);
	text = text.replace(/\s+/g, " ").trim();
	text = stripWrapping(text);
	text = text.replace(/\s+/g, " ").trim();
	// Remove a dangling closing emphasis marker left behind by lines like
	// "**Píldora 1: Título**" where the opening marker wrapped the marker line.
	for (const token of ["**", "__", "*", "_"]) {
		const occurrences = text.split(token).length - 1;
		if (occurrences % 2 === 1 && text.endsWith(token)) {
			text = text.slice(0, -token.length).trim();
		}
	}
	if (text.length > MAX_TITLE_LENGTH) text = text.slice(0, MAX_TITLE_LENGTH).trim();
	return text;
}

function cleanBody(lines: string[]): string {
	const paragraphs: string[] = [];
	let current: string[] = [];
	const flush = () => {
		if (current.length === 0) return;
		paragraphs.push(current.join(" ").replace(/\s+/g, " ").trim());
		current = [];
	};
	for (const rawLine of lines) {
		const line = rawLine.trim();
		if (line.length === 0) {
			flush();
			continue;
		}
		if (isNoiseLine(line)) continue;
		current.push(line.replace(/^>\s*/, ""));
	}
	flush();
	let body = paragraphs.filter((item) => item.length > 0).join("\n\n").trim();
	body = stripWrapping(body);
	if (body.length > MAX_BODY_LENGTH) body = body.slice(0, MAX_BODY_LENGTH).trim();
	return body;
}

function parseSegment(lines: string[], markerRemainder: string): Pildora | null {
	// Keep blank lines so cleanBody can preserve paragraph breaks as \n\n.
	const contentLines = lines
		.map((line) => line.trim())
		.filter((line) => !isNoiseLine(line));
	const firstIndex = contentLines.findIndex((line) => line.length > 0);
	if (firstIndex === -1) return null;

	let title = cleanTitle(markerRemainder);
	let bodyLines: string[];
	if (title) {
		bodyLines = contentLines;
		if (cleanTitle(contentLines[firstIndex] ?? "") === title) {
			// Some models repeat the title on the next line after "Píldora N: Título".
			bodyLines = contentLines.slice(firstIndex + 1);
		}
	} else {
		title = cleanTitle(contentLines[firstIndex] ?? "");
		bodyLines = contentLines.slice(firstIndex + 1);
	}

	const body = cleanBody(bodyLines);
	if (!title || !body) return null;
	return { id: newId("p"), title, body };
}

export function parsePildoras(raw: string): Pildora[] {
	if (typeof raw !== "string" || raw.trim().length === 0) return [];
	const lines = raw.replace(/\r\n?/g, "\n").split("\n");

	const markerIndexes: Array<{ index: number; remainder: string }> = [];
	lines.forEach((line, index) => {
		const match = MARKER_RE.exec(line);
		if (match) {
			const remainder = (match[2] ?? "").replace(/^[:.\-–—]+\s*/, "").trim();
			markerIndexes.push({ index, remainder });
		}
	});

	const segments: Array<{ lines: string[]; remainder: string }> = [];

	if (markerIndexes.length > 0) {
		// Ignore any prose before the first marker.
		for (let i = 0; i < markerIndexes.length; i += 1) {
			const marker = markerIndexes[i]!;
			const next = markerIndexes[i + 1];
			const block = lines.slice(marker.index + 1, next ? next.index : lines.length);
			// Split blocks on separator lines too, in case markers were omitted
			// for some of the píldoras.
			let current: string[] = [];
			let first = true;
			const pushSegment = (segmentLines: string[], remainder: string) => {
				if (segmentLines.some((line) => line.trim().length > 0 && !isNoiseLine(line))) {
					segments.push({ lines: segmentLines, remainder });
				}
			};
			for (const line of block) {
				if (SEPARATOR_RE.test(line)) {
					pushSegment(current, first ? marker.remainder : "");
					current = [];
					first = false;
					continue;
				}
				current.push(line);
			}
			pushSegment(current, first ? marker.remainder : "");
		}
	} else {
		// No markers: treat the whole text as a single píldora, ignoring standalone fences.
		segments.push({ lines, remainder: "" });
	}

	const result: Pildora[] = [];
	const seen = new Set<string>();
	for (const segment of segments) {
		const pildora = parseSegment(segment.lines, segment.remainder);
		if (!pildora) continue;
		const key = `${pildora.title}\u0000${pildora.body}`;
		if (seen.has(key)) continue;
		seen.add(key);
		result.push(pildora);
	}
	return result;
}
