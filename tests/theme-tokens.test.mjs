import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles/theme.css", import.meta.url), "utf8").replace(
	/\/\*[\s\S]*?\*\//g,
	"",
);

function declarations(block) {
	return Object.fromEntries(
		[...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
	);
}

const root = declarations(css.slice(css.indexOf(":root"), css.indexOf("}")));
const supports = css.slice(css.indexOf("@supports not (color: light-dark("));
const fallback = declarations(supports.slice(supports.indexOf(":root"), supports.indexOf("}")));

/** Resolves var() and light-dark() to a hex color, or null for computed values. */
function resolve(name, mode) {
	let value = root[name];
	assert.ok(value, `${name} is missing from :root in theme.css`);
	const pair = value.match(/^light-dark\(\s*(.+?)\s*,\s*(.+?)\s*\)$/);
	if (pair) value = mode === "light" ? pair[1] : pair[2];
	const ref = value.match(/^var\((--[\w-]+)\)$/);
	if (ref) return resolve(ref[1], mode);
	return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

function contrast(a, b) {
	const luminance = (hex) => {
		const [r, g, b] = [1, 3, 5].map((i) => {
			const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
			return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ["--color-bg", "--color-bg-subtle", "--color-surface", "--color-surface-raised"];
const TEXT = [
	"--color-text",
	"--color-text-secondary",
	"--color-muted",
	"--color-brand",
	"--color-action",
	"--color-accent-teal",
	"--color-accent-lilac",
	"--color-success",
	"--color-warning",
	"--color-danger",
	"--color-info",
].filter((name) => name in root);

for (const mode of ["light", "dark"]) {
	test(`${mode}: text colors reach AA contrast (4.5:1) on every surface`, () => {
		for (const text of TEXT) {
			for (const surface of SURFACES) {
				const ratio = contrast(resolve(text, mode), resolve(surface, mode));
				assert.ok(ratio >= 4.5, `${text} on ${surface} is ${ratio.toFixed(2)}:1 in ${mode} mode`);
			}
		}
	});

	test(`${mode}: button labels reach AA contrast on their button`, () => {
		for (const name of ["brand", "action"].filter((n) => `--color-${n}` in root)) {
			const ratio = contrast(resolve(`--color-on-${name}`, mode), resolve(`--color-${name}`, mode));
			assert.ok(ratio >= 4.5, `--color-on-${name} is ${ratio.toFixed(2)}:1 in ${mode} mode`);
		}
	});

	test(`${mode}: risk colors stay distinct from each other and from the brand accents`, () => {
		const names = ["--color-success", "--color-warning", "--color-danger", "--color-accent-lilac"];
		const seen = new Map();
		for (const name of names) {
			const color = resolve(name, mode);
			assert.ok(!seen.has(color), `${name} and ${seen.get(color)} are both ${color} in ${mode} mode`);
			seen.set(color, name);
		}
	});
}

test("the fallback for browsers without light-dark() matches the light theme", () => {
	for (const [name, value] of Object.entries(root)) {
		if (!name.startsWith("--color-") || !resolve(name, "light")) continue;
		assert.equal(fallback[name]?.toLowerCase(), resolve(name, "light"), `${name} (${value})`);
	}
});
