#!/usr/bin/env node
// Website standards ratchet. Rules and rationale: Skills/jurisdata-web/SKILL.md
import { globSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const TOKEN_FILES = new Set(["src/styles/tokens.css", "src/styles/theme.css"]);

const blank = (text) => text.replace(/[^\n]/g, " ");

function stripComments(text) {
	return text
		.replace(/\/\*[\s\S]*?\*\//g, blank)
		.replace(/<!--[\s\S]*?-->/g, blank)
		.replace(/(^|\s)\/\/[^\n]*/g, blank);
}

export const RULES = [
	{
		id: "raw-color",
		applies: () => true,
		prepare: (text, file) =>
			TOKEN_FILES.has(file)
				? text.replace(/--[\w-]+\s*:[^;{}]*;|@supports[^{]*/g, blank)
				: text,
		pattern: /(?<![&\w/"'=-])#[0-9a-f]{3,8}\b|(?<=(?<!href=)["'])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?=["'])|\b(?:rgb|hsl)a?\(/gi,
		fix: "Use a semantic token (var(--color-*)). New colors are declared once, as a token in src/styles/theme.css.",
	},
	{
		id: "shell-route",
		applies: (file) => file.startsWith("src/layouts/"),
		prepare: (text) => text.replace(/^import[^\n]*$/gm, blank),
		pattern: /["'`]\/(?!_emdash|\/)[a-z][\w\-/.]*["'`]/g,
		fix: "Links in the shell come from an EmDash menu (getMenu). Add, hide or rename them in Admin > Menus.",
	},
	{
		id: "menu-label-logic",
		applies: (file) => file.endsWith(".astro"),
		pattern: /\.label\b[^\n;]{0,60}?(?:[!=]==|\.includes\()|\.test\([^\n)]*\.label\b/g,
		fix: "Render menu labels as the CMS returns them. Change the label in Admin > Menus.",
	},
	{
		id: "cms-copy-in-code",
		applies: (file) => file.endsWith(".astro"),
		pattern: /_type:\s*["']block["']|\.\.\.block\b/g,
		fix: "Edit the entry's blocks in EmDash and render them with <PageBlocks>. Mirror fresh-install copy in seed/seed.json.",
	},
	{
		id: "contact-in-code",
		applies: (file) => file.endsWith(".astro"),
		pattern: /mailto:|https?:\/\/(?:wa\.me|api\.whatsapp)/g,
		fix: "Contact links are content: put them in a CMS menu, block or page.",
	},
	{
		id: "remote-asset",
		applies: (file) => !file.endsWith(".ts"),
		pattern: /<(?:script|img|link|iframe|source|video)\b[^>]*?\s(?:src|href)=["'{`]+https?:|url\(\s*["']?https?:|@import\s+(?:url\()?["']?https?:/g,
		fix: "Host media in EmDash and load fonts through astro.config.mjs.",
	},
	{
		id: "raw-img",
		applies: (file) => file.endsWith(".astro"),
		pattern: /<img\b/g,
		fix: 'Use <Image> from "emdash/ui" or the CardImage component.',
	},
	{
		id: "placeholder-link",
		applies: (file) => file.endsWith(".astro"),
		pattern: /href=["'](?:#|javascript:[^"']*)["']/g,
		fix: "Link to a real destination, or leave the element out until there is one.",
	},
	{
		id: "inline-style",
		applies: (file) => file.endsWith(".astro"),
		pattern: /\sstyle="/g,
		fix: "Use an existing jd-* class or the component's <style> block.",
	},
	{
		id: "important",
		applies: () => true,
		pattern: /!important/g,
		fix: "Fix the selector or its order instead of overriding it.",
	},
	{
		id: "type-suppression",
		applies: () => true,
		raw: true,
		pattern: /@ts-(?:ignore|expect-error|nocheck)|\bas any\b/g,
		fix: "Type the value. Collection types come from emdash-env.d.ts.",
	},
];

export function scanFile(file, source) {
	const clean = stripComments(source);
	const violations = [];
	for (const rule of RULES) {
		if (!rule.applies(file)) continue;
		const base = rule.raw ? source : clean;
		const text = rule.prepare ? rule.prepare(base, file) : base;
		for (const match of text.matchAll(rule.pattern)) {
			violations.push({
				rule: rule.id,
				file,
				line: text.slice(0, match.index).split("\n").length,
				text: match[0].trim(),
			});
		}
	}
	return violations;
}

/** `astro check` output -> [{ rule: "types", file, line, text }] */
export function parseTypeErrors(output) {
	const plain = output.replace(/\x1b\[[0-9;]*m/g, "");
	return [...plain.matchAll(/^(\S.*?):(\d+):\d+ - error ([^\n]*)/gm)].map((m) => ({
		rule: "types",
		file: m[1],
		line: Number(m[2]),
		text: m[3],
	}));
}

export function countByRule(violations) {
	const counts = {};
	for (const { rule, file } of violations) {
		counts[rule] ??= {};
		counts[rule][file] = (counts[rule][file] ?? 0) + 1;
	}
	return counts;
}

export function findRegressions(counts, baseline) {
	return Object.entries(counts).flatMap(([rule, files]) =>
		Object.entries(files)
			.map(([file, count]) => ({ rule, file, count, allowed: baseline[rule]?.[file] ?? 0 }))
			.filter(({ count, allowed }) => count > allowed),
	);
}

/** Lowers recorded exceptions to the current counts. Never adds or raises one. */
export function lowerBaseline(counts, baseline, checkedRules) {
	const next = {};
	for (const [rule, files] of Object.entries(baseline)) {
		if (!checkedRules.includes(rule)) {
			next[rule] = files;
			continue;
		}
		const kept = Object.entries(files)
			.map(([file, allowed]) => [file, Math.min(allowed, counts[rule]?.[file] ?? 0)])
			.filter(([, allowed]) => allowed > 0);
		if (kept.length > 0) next[rule] = Object.fromEntries(kept);
	}
	return next;
}

function main() {
	const args = process.argv.slice(2);
	const root = process.cwd();
	const baselinePath = path.join(root, "standards/baseline.json");
	const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
	const withTypes = args.includes("--types");

	let violations;
	let checkedRules;
	if (withTypes) {
		const run = spawnSync("npx", ["astro", "check"], { cwd: root, encoding: "utf8" });
		const output = `${run.stdout}${run.stderr}`;
		if (!/^- \d+ errors?/m.test(output.replace(/\x1b\[[0-9;]*m/g, ""))) {
			console.error(output);
			console.error("astro check did not finish.");
			process.exit(1);
		}
		violations = parseTypeErrors(output);
		checkedRules = ["types"];
	} else {
		violations = globSync("src/**/*.{astro,ts,css}", { cwd: root })
			.map((file) => file.split(path.sep).join("/"))
			.sort()
			.flatMap((file) => scanFile(file, readFileSync(path.join(root, file), "utf8")));
		checkedRules = RULES.map((rule) => rule.id);
	}

	const counts = countByRule(violations);
	if (args.includes("--lower")) {
		writeFileSync(
			baselinePath,
			`${JSON.stringify(lowerBaseline(counts, baseline, checkedRules), null, "\t")}\n`,
		);
	}

	const regressions = findRegressions(counts, baseline);
	for (const { rule, file, count, allowed } of regressions) {
		console.error(`\n${file}  [${rule}]  ${count} found, ${allowed} allowed`);
		for (const v of violations.filter((v) => v.rule === rule && v.file === file)) {
			console.error(`  ${file}:${v.line}  ${v.text}`);
		}
		const fix = RULES.find((r) => r.id === rule)?.fix ?? "Fix the type errors this change adds.";
		console.error(`  Fix: ${fix}`);
	}
	if (regressions.length > 0) {
		console.error("\nStandards check failed. See Skills/jurisdata-web/SKILL.md");
		process.exit(1);
	}
	console.log(`Standards check passed (${checkedRules.join(", ")}).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
