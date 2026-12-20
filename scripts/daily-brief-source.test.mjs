import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createDailyBriefSource } from "../src/lib/daily-brief-source.ts";

const canViewPrivate = (user) => user?.id === "allowed";

function makeItem(url, overrides = {}) {
	return {
		title: `Headline for ${url}`,
		date: "2026-12-19",
		tags: ["one", "two", "three"],
		body: ["Private body paragraph"],
		source: "Example source",
		url,
		...overrides,
	};
}

function makeSource(files) {
	const rawFiles = Object.fromEntries(
		Object.entries(files).map(([path, document]) => [path, JSON.stringify(document)]),
	);
	return createDailyBriefSource(rawFiles, { canViewPrivate });
}

function ok(result) {
	assert.equal(result.status, "ok");
	return result.data;
}

test("public projection defaults to including all headline metadata and exposes only public fields", () => {
	const source = makeSource({
		"daily-brief/data-2026-12-19.json": {
			idioma: "es",
			generado: "2026-12-19T18:30:00+01:00",
			cyber: [
				makeItem("https://example.com/private", { visibility: "private" }),
				makeItem("https://example.com/default-public"),
				makeItem("https://example.com/public", {
					visibility: "public",
					publicSummary: "Approved public summary",
				}),
			],
		},
	});

	const feed = ok(source.getFeed({ audience: "public" }));
	assert.equal(feed.totalItems, 2);
	assert.equal(feed.items.length, 2);
	const item = feed.items.find((entry) => entry.url === "https://example.com/public");
	assert.equal(item.projection, "public");
	assert.equal(item.summary, "Approved public summary");
	const defaultPublic = feed.items.find(
		(entry) => entry.url === "https://example.com/default-public",
	);
	assert.equal("summary" in defaultPublic, false);
	for (const entry of feed.items) {
		assert.equal("body" in entry, false);
		assert.equal("tags" in entry, false);
		assert.equal("where" in entry, false);
	}

	const ticker = ok(source.getTicker({ audience: "public" }));
	assert.deepEqual(ticker.map((entry) => entry.url), [
		"https://example.com/default-public",
		"https://example.com/public",
	]);
});

test("public projection does not derive a summary from the private body", () => {
	const source = makeSource({
		"daily-brief/data-2026-12-19.json": {
			cyber: [makeItem("https://example.com/public")],
		},
	});
	const feed = ok(source.getFeed({ audience: "public" }));
	assert.equal("summary" in feed.items[0], false);
	assert.equal("body" in feed.items[0], false);
});

test("dates and explicit lookups do not reveal briefs whose items are all explicitly private", () => {
	const source = makeSource({
		"daily-brief/data-2026-12-19.json": {
			cyber: [makeItem("https://example.com/private", { visibility: "private" })],
		},
	});
	assert.deepEqual(ok(source.listDates({ audience: "public" })), []);
	assert.equal(source.getFeed({ audience: "public" }).status, "not_found");
	assert.equal(source.getFeed({ audience: "public", date: "2026-12-19" }).status, "not_found");
	assert.equal(source.getFeed({ audience: "public", date: "not-a-date" }).status, "not_found");
});

test("private projection enforces the injected Daily Brief access guard", () => {
	const source = makeSource({
		"daily-brief/data-2026-12-19.json": {
			cyber: [makeItem("https://example.com/private")],
		},
	});
	assert.equal(source.getFeed({ audience: "private" }).status, "denied");
	assert.equal(source.getFeed({ audience: "private", user: { id: "other" } }).status, "denied");
	assert.equal(source.listDates({ audience: "private" }).status, "denied");

	const feed = ok(source.getFeed({ audience: "private", user: { id: "allowed" } }));
	assert.equal(feed.items[0].projection, "private");
	assert.deepEqual(feed.items[0].body, ["Private body paragraph"]);
	assert.deepEqual(feed.items[0].tags, ["one", "two", "three"]);
	assert.deepEqual(ok(source.listDates({ audience: "private", user: { id: "allowed" } })), ["2026-12-19"]);
});

test("latest public brief skips newer dates whose items are all explicitly private", () => {
	const source = makeSource({
		"daily-brief/data-2026-12-20.json": {
			cyber: [
				makeItem("https://example.com/new-private", {
					date: "2026-12-20",
					visibility: "private",
				}),
			],
		},
		"daily-brief/data-2026-12-19.json": {
			cyber: [makeItem("https://example.com/old-public")],
		},
	});
	const publicFeed = ok(source.getFeed({ audience: "public" }));
	assert.equal(publicFeed.briefDate, "2026-12-19");
	assert.deepEqual(ok(source.listDates({ audience: "public" })), ["2026-12-19"]);

	const privateFeed = ok(source.getFeed({ audience: "private", user: { id: "allowed" } }));
	assert.equal(privateFeed.briefDate, "2026-12-20");
});

test("feed sorting, section filters, totals, and limits are deterministic", () => {
	const source = makeSource({
		"daily-brief/data-2026-12-19.json": {
			cyber: [
				makeItem("https://example.com/older", { date: "2026-12-18", visibility: "public" }),
				makeItem("https://example.com/cyber-new", { visibility: "public" }),
			],
			reg: [makeItem("https://example.com/reg-new", { visibility: "public" })],
		},
	});
	const feed = ok(source.getFeed({ audience: "public", limit: 2 }));
	assert.equal(feed.totalItems, 3);
	assert.deepEqual(feed.items.map((item) => item.url), [
		"https://example.com/cyber-new",
		"https://example.com/reg-new",
	]);
	const section = ok(source.getFeed({ audience: "public", section: "reg" }));
	assert.equal(section.totalItems, 1);
	assert.deepEqual(section.items.map((item) => item.url), ["https://example.com/reg-new"]);
	assert.throws(() => source.getFeed({ audience: "public", limit: 0 }), RangeError);
});

test("unsafe URLs and invalid visibility metadata fail closed at build time", () => {
	assert.throws(() => makeSource({
		"daily-brief/data-2026-12-19.json": {
			cyber: [makeItem("javascript:alert(1)", { visibility: "public" })],
		},
	}), /HTTP\(S\) URL/);
	assert.throws(() => makeSource({
		"daily-brief/data-2026-12-19.json": {
			cyber: [makeItem("https://user:password@example.com/private", { visibility: "public" })],
		},
	}), /embedded credentials/);
	assert.throws(() => makeSource({
		"daily-brief/data-2026-12-19.json": {
			cyber: [makeItem("https://example.com/public", { visibility: "publick" })],
		},
	}), /visibility/);
});

test("unknown sections are rejected consistently even when no brief is eligible", () => {
	const source = makeSource({});
	assert.throws(() => source.getFeed({ audience: "public", section: "unknown" }), RangeError);
	assert.throws(() => source.getTicker({ audience: "public", section: "unknown" }), RangeError);
});

test("all real Daily Brief JSON documents satisfy the source contract", () => {
	const directory = new URL("../daily-brief/", import.meta.url);
	const files = readdirSync(directory).filter((name) => /^data-\d{4}-\d{2}-\d{2}\.json$/.test(name));
	assert.ok(files.length > 0, "expected at least one real Daily Brief JSON document");
	const rawFiles = Object.fromEntries(files.map((name) => [
		`daily-brief/${name}`,
		readFileSync(new URL(`../daily-brief/${name}`, import.meta.url), "utf8"),
	]));
	assert.doesNotThrow(() => createDailyBriefSource(rawFiles, { canViewPrivate }));
});
