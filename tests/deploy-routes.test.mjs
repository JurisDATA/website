import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const script = readFileSync(new URL("scripts/deploy-hetz1.sh", root), "utf8");

/** Paths the deploy script requires to answer 200; anything else rolls production back. */
function requiredPaths() {
	return [...script.matchAll(/for path in ([^\n;]+); do\s*\n\s*expect_http "[^"]*\$path" 200/g)].flatMap(
		([, list]) => list.trim().split(/\s+/),
	);
}

function hasRoute(path) {
	const base = `src/pages${path === "/" ? "/index" : path}`;
	const parent = base.slice(0, base.lastIndexOf("/"));
	return [`${base}.astro`, `${base}.ts`, `${base}/index.astro`, `${base}/index.ts`, `${parent}/[slug].astro`].some(
		(file) => existsSync(new URL(file, root)),
	);
}

test("every route the deploy requires exists", () => {
	const paths = requiredPaths();
	assert.ok(paths.includes("/") && paths.length > 10, "could not read the smoke list");
	assert.deepEqual(paths.filter((path) => !hasRoute(path)), []);
});

test("the deploy does not require a section that is switched off", async (t) => {
	const registry = new URL("src/config/sections.ts", root);
	if (!existsSync(registry)) return t.skip("no section registry");
	const { isSectionEnabledPath } = await import(registry.href);
	assert.deepEqual(
		requiredPaths().filter((path) => !isSectionEnabledPath(path)),
		[],
		"update smoke_internal and smoke_public in scripts/deploy-hetz1.sh with the section change",
	);
});
