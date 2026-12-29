import test from "node:test";
import assert from "node:assert/strict";
import {
	countByRule,
	findRegressions,
	lowerBaseline,
	parseTypeErrors,
	scanFile,
} from "../scripts/check-standards.mjs";

const rulesFor = (file, source) => scanFile(file, source).map((v) => v.rule);

const REJECTED = [
	["raw-color", "src/pages/a.astro", "<style>.a { color: #34dca2; }</style>"],
	["raw-color", "src/pages/a.astro", '<svg><path fill="#34dca2" /></svg>'],
	["raw-color", "src/styles/theme.css", ".a { background: rgba(0, 0, 0, 0.3); }"],
	["raw-color", "src/pages/a.astro", "<style>.a { --mine: #34dca2; }</style>"],
	["shell-route", "src/layouts/Base.astro", 'const HIDDEN = new Set(["/legaton"]);'],
	["menu-label-logic", "src/layouts/Base.astro", 'item.label.trim().toLowerCase() === "intelligence"'],
	["menu-label-logic", "src/layouts/Base.astro", "!/^(rss|buscar)$/i.test(item.label.trim())"],
	["cms-copy-in-code", "src/pages/index.astro", 'const cta = { body: [{ _type: "block" }] };'],
	["cms-copy-in-code", "src/pages/index.astro", "blocks.map((block) => ({ ...block, ...cta }))"],
	["contact-in-code", "src/pages/index.astro", '<a href="mailto:a@b.co">Escríbenos</a>'],
	["remote-asset", "src/pages/a.astro", '<script src="https://cdn.tailwindcss.com"></script>'],
	["remote-asset", "src/styles/theme.css", "@import url('https://fonts.googleapis.com/css2');"],
	["raw-img", "src/pages/a.astro", '<img src="/a.png" alt="" />'],
	["placeholder-link", "src/pages/a.astro", '<a href="#">Pronto</a>'],
	["inline-style", "src/pages/a.astro", '<p style="margin: 0">a</p>'],
	["important", "src/styles/theme.css", ".a { margin: 0 !important; }"],
	["type-suppression", "src/utils/a.ts", "// @ts-ignore"],
];

for (const [rule, file, source] of REJECTED) {
	test(`rejects ${rule}: ${source}`, () => assert.deepEqual(new Set(rulesFor(file, source)), new Set([rule])));
}

const ACCEPTED = [
	["src/styles/theme.css", ":root { --color-brand: light-dark(#096a57, #baaee9); }"],
	["src/styles/theme.css", "@supports not (color: light-dark(#000, #fff)) { :root { --a: #000000; } }"],
	["src/styles/theme.css", "/* #096a57 is 5.84:1 */ .a { color: var(--color-brand); }"],
	["src/pages/a.astro", '<a href="#main-content">Saltar</a> <a href="/faq#add">FAQ</a> &#8217;'],
	["src/pages/a.astro", "<span style={`width:${pct}%`} />"],
	["src/pages/a.astro", '<a href="https://www.sic.gov.co" rel="noopener">SIC</a>'],
	["src/layouts/Base.astro", 'import Icon from "/src/Icon.astro";\n{menu.items.map((item) => item.label)}'],
	["src/layouts/Base.astro", '<a href="/">Inicio</a> <a href="/_emdash/admin">Admin</a>'],
];

for (const [file, source] of ACCEPTED) {
	test(`accepts ${source.slice(0, 60)}`, () => assert.deepEqual(rulesFor(file, source), []));
}

test("reports the line of each violation", () => {
	const [violation] = scanFile("src/pages/a.astro", "---\n/* a\nb */\n---\n<img />");
	assert.equal(violation.line, 5);
});

test("a recorded exception passes and one more fails", () => {
	const baseline = { "raw-img": { "a.astro": 1 } };
	assert.deepEqual(findRegressions({ "raw-img": { "a.astro": 1 } }, baseline), []);
	assert.deepEqual(findRegressions({ "raw-img": { "a.astro": 2 } }, baseline), [
		{ rule: "raw-img", file: "a.astro", count: 2, allowed: 1 },
	]);
});

test("--lower only ever reduces the baseline", () => {
	const baseline = { "raw-img": { "a.astro": 3, "b.astro": 1 }, types: { "c.ts": 2 } };
	const counts = { "raw-img": { "a.astro": 1, "new.astro": 5 }, important: { "a.css": 1 } };
	assert.deepEqual(lowerBaseline(counts, baseline, ["raw-img", "important"]), {
		"raw-img": { "a.astro": 1 },
		types: { "c.ts": 2 },
	});
});

test("reads errors from colored astro check output", () => {
	const line = "\x1b[96msrc/a.ts\x1b[0m:\x1b[93m8\x1b[0m:\x1b[93m2\x1b[0m - \x1b[91merror\x1b[0m\x1b[90m ts(1): \x1b[0mBad";
	assert.deepEqual(countByRule(parseTypeErrors(`${line}\nResult`)), { types: { "src/a.ts": 1 } });
});
