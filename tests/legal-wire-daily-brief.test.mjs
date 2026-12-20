import test from "node:test";
import assert from "node:assert/strict";
import { createDailyBriefSource } from "../src/lib/daily-brief-source.ts";
import { parseLegalWireConfig } from "../src/lib/legal-wire/config.ts";
import {
	createDailyBriefLegalWireReader,
	dailyBriefFreshnessMs,
	mapDailyBriefFeedToLegalWire,
} from "../src/lib/legal-wire/daily-brief.ts";
import { createLegalWireService } from "../src/lib/legal-wire/service.ts";
import { deriveLegalWireStatus } from "../src/lib/legal-wire/status.ts";

function makeItem(url, overrides = {}) {
	return {
		title: `Headline for ${url}`,
		date: "2026-12-19",
		tags: ["internal-tag", "do-not-leak-tag"],
		body: ["PRIVATE BODY DO NOT LEAK"],
		source: "Example source",
		url,
		...overrides,
	};
}

function makeDailyBriefSource(documents) {
	const rawFiles = Object.fromEntries(
		Object.entries(documents).map(([name, document]) => [
			`daily-brief/${name}`,
			JSON.stringify(document),
		]),
	);
	return createDailyBriefSource(rawFiles, { canViewPrivate: () => false });
}

function defaultConfig(overrides = {}) {
	return parseLegalWireConfig({
		LEGAL_WIRE_REFRESH_INTERVAL_MS: "60000",
		LEGAL_WIRE_FRESHNESS_THRESHOLD_MS: "180000",
		...overrides,
	});
}

test("explicitly private Daily Brief items stay out of the public Legal Wire source", async () => {
	const source = makeDailyBriefSource({
		"data-2026-12-19.json": {
			idioma: "es",
			generado: "2026-12-19T18:30:00+01:00",
			cyber: [
				makeItem("https://example.org/private", {
					title: "Private headline",
					visibility: "private",
				}),
			],
		},
	});
	const reader = createDailyBriefLegalWireReader(source);
	const result = await reader();
	assert.deepEqual(result, { ok: true, items: [], freshnessAtMs: null });

	const generatedMs = Date.parse("2026-12-19T18:30:00+01:00");
	const service = createLegalWireService({
		config: defaultConfig(),
		source: reader,
		now: () => generatedMs + 30_000,
	});
	const snapshot = await service.getSnapshot();
	assert.deepEqual(snapshot, { items: [], lastSuccessfulAt: null, lastAttemptFailed: false });
	assert.equal(JSON.stringify(snapshot).includes("Private headline"), false);
	assert.equal(
		deriveLegalWireStatus(snapshot, generatedMs + 30_000, 180_000),
		"offline",
	);
});

test("Daily Brief items are included in Legal Wire by default unless explicitly private", async () => {
	const source = makeDailyBriefSource({
		"data-2026-12-19.json": {
			idioma: "es",
			generado: "2026-12-19T18:30:00+01:00",
			cyber: [makeItem("https://example.org/default", { title: "Default public headline" })],
		},
	});
	const result = await createDailyBriefLegalWireReader(source)();
	assert.equal(result.ok, true);
	assert.equal(result.items.length, 1);
	assert.equal(result.items[0].title, "Default public headline");
	assert.equal(result.items[0].source, "Example source");
	assert.equal("summary" in result.items[0], false);
	assert.equal(JSON.stringify(result.items).includes("PRIVATE BODY DO NOT LEAK"), false);
});

test("maps Daily Brief items to the Legal Wire public whitelist without private fields", async () => {
	const source = makeDailyBriefSource({
		"data-2026-12-19.json": {
			idioma: "es",
			generado: "2026-12-19T18:30:00+01:00",
			cyber: [
				makeItem("https://example.org/private", {
					title: "Private headline",
					visibility: "private",
				}),
			],
			reg: [
				makeItem("https://example.org/public-reg", {
					date: "2026-12-19",
					title: "Public regulatory headline",
					source: "Fuente Pública",
					visibility: "public",
					publicSummary: "Approved summary only",
				}),
			],
			ai: [
				makeItem("https://example.org/public-ai", {
					date: "2026-12-18",
					title: "Public AI headline",
					source: "Fuente IA",
					visibility: "public",
				}),
			],
			latam: [
				makeItem("https://example.org/public-latam", {
					date: "2026-12-19",
					title: "Public LATAM headline",
					source: "Fuente LATAM",
					visibility: "public",
					publicSummary: "LATAM summary",
				}),
			],
		},
	});
	const config = defaultConfig();
	const generatedMs = Date.parse("2026-12-19T18:30:00+01:00");
	const reader = createDailyBriefLegalWireReader(source);
	const service = createLegalWireService({
		config,
		source: reader,
		now: () => generatedMs + 60_000,
	});
	const snapshot = await service.getSnapshot();

	assert.deepEqual(
		snapshot.items.map((item) => item.id),
		[
			"2026-12-19:reg:https://example.org/public-reg",
			"2026-12-19:latam:https://example.org/public-latam",
			"2026-12-19:ai:https://example.org/public-ai",
		],
	);
	const [reg, latam, ai] = snapshot.items;
	assert.deepEqual(reg, {
		id: "2026-12-19:reg:https://example.org/public-reg",
		title: "Public regulatory headline",
		url: "https://example.org/public-reg",
		publishedAt: "2026-12-19T00:00:00.000Z",
		source: "Fuente Pública",
		summary: "Approved summary only",
	});
	assert.deepEqual(latam, {
		id: "2026-12-19:latam:https://example.org/public-latam",
		title: "Public LATAM headline",
		url: "https://example.org/public-latam",
		publishedAt: "2026-12-19T00:00:00.000Z",
		source: "Fuente LATAM",
		summary: "LATAM summary",
	});
	assert.equal("summary" in ai, false);
	assert.equal(ai.publishedAt, "2026-12-18T00:00:00.000Z");

	assert.equal(snapshot.lastSuccessfulAt, new Date(generatedMs).toISOString());
	assert.equal(snapshot.lastAttemptFailed, false);
	const serialized = JSON.stringify(snapshot);
	for (const secret of [
		"PRIVATE BODY DO NOT LEAK",
		"Private headline",
		"internal-tag",
		"do-not-leak-tag",
		"body",
		"tags",
		"where",
		"projection",
	]) {
		assert.equal(serialized.includes(secret), false, `leaked ${secret}`);
	}
	for (const item of snapshot.items) {
		assert.deepEqual(
			Object.keys(item).every((key) =>
				["id", "title", "url", "publishedAt", "source", "summary"].includes(key),
			),
			true,
		);
	}
});

test("Daily Brief freshness uses generatedAt, not refresh time, so old data never becomes Live", async () => {
	const generatedMs = Date.parse("2026-12-19T18:30:00+01:00");
	const source = makeDailyBriefSource({
		"data-2026-12-19.json": {
			generado: "2026-12-19T18:30:00+01:00",
			reg: [
				makeItem("https://example.org/public", {
					date: "2026-12-19",
					visibility: "public",
				}),
			],
		},
	});
	const config = defaultConfig();
	let now = generatedMs + 30_000;
	const service = createLegalWireService({
		config,
		source: createDailyBriefLegalWireReader(source),
		now: () => now,
	});
	const fresh = await service.getSnapshot();
	assert.equal(fresh.lastSuccessfulAt, new Date(generatedMs).toISOString());
	assert.equal(fresh.lastAttemptFailed, false);
	assert.equal(deriveLegalWireStatus(fresh, now, config.freshnessThresholdMs), "live");

	now = generatedMs + config.freshnessThresholdMs + 1000;
	const stale = await service.getSnapshot();
	assert.equal(stale.lastAttemptFailed, false);
	assert.equal(stale.lastSuccessfulAt, new Date(generatedMs).toISOString());
	assert.equal(stale.items.length, 1);
	assert.equal(deriveLegalWireStatus(stale, now, config.freshnessThresholdMs), "delayed");
});

test("Daily Brief freshness falls back to briefDate when generatedAt is absent", () => {
	assert.equal(
		dailyBriefFreshnessMs({ briefDate: "2026-12-19" }),
		Date.parse("2026-12-19T00:00:00.000Z"),
	);
	assert.equal(
		dailyBriefFreshnessMs({ briefDate: "2026-12-19", generatedAt: "2026-12-19T18:30:00Z" }),
		Date.parse("2026-12-19T18:30:00Z"),
	);
	assert.equal(dailyBriefFreshnessMs({ briefDate: "bad-date" }), null);

	const source = makeDailyBriefSource({
		"data-2026-12-19.json": {
			cyber: [
				makeItem("https://example.org/public", {
					date: "2026-12-19",
					visibility: "public",
				}),
			],
		},
	});
	return createDailyBriefLegalWireReader(source)().then((result) => {
		assert.equal(result.ok, true);
		assert.equal(result.freshnessAtMs, Date.parse("2026-12-19T00:00:00.000Z"));
	});
});

test("mapping filters out non-public projection objects defensively", () => {
	const mapped = mapDailyBriefFeedToLegalWire({
		briefDate: "2026-12-19",
		language: "es",
		totalItems: 2,
		items: [
			{
				id: "public",
				briefDate: "2026-12-19",
				section: "reg",
				title: "Public",
				date: "2026-12-19",
				source: "Source",
				url: "https://example.org/public",
				language: "es",
				projection: "public",
				summary: "Safe <b>summary</b>",
			},
			{
				id: "private",
				briefDate: "2026-12-19",
				section: "reg",
				title: "Private secret title",
				date: "2026-12-19",
				source: "Source",
				url: "https://example.org/private",
				language: "es",
				projection: "private",
				summary: "Private body",
				tags: ["private"],
				body: ["Private body"],
			},
		],
	});
	assert.equal(mapped.length, 1);
	assert.equal(mapped[0].title, "Public");
	assert.equal(mapped[0].summary, "Safe summary");
	assert.equal(JSON.stringify(mapped).includes("Private"), false);
});

test("Daily Brief reader catches source failures without leaking errors and service keeps cached items", async () => {
	const broken = createDailyBriefLegalWireReader({
		getFeed() {
			throw new Error("raw secret failure");
		},
	});
	assert.deepEqual(await broken(), { ok: false });

	const generatedMs = Date.parse("2026-12-19T18:30:00+01:00");
	const item = {
		id: "2026-12-19:reg:https://example.org/public",
		title: "Headline",
		url: "https://example.org/public",
		publishedAt: "2026-12-19T00:00:00.000Z",
		source: "Source",
	};
	let shouldFail = false;
	const reader = async () =>
		shouldFail
			? { ok: false }
			: { ok: true, items: [item], freshnessAtMs: generatedMs };
	let now = generatedMs + 30_000;
	const service = createLegalWireService({
		config: defaultConfig(),
		source: reader,
		now: () => now,
	});
	const good = await service.getSnapshot();
	assert.equal(good.items.length, 1);
	assert.equal(good.lastAttemptFailed, false);

	shouldFail = true;
	now = generatedMs + 30_000 + 200_000;
	const failed = await service.getSnapshot();
	assert.deepEqual(failed.items, good.items);
	assert.equal(failed.lastSuccessfulAt, good.lastSuccessfulAt);
	assert.equal(failed.lastAttemptFailed, true);
	assert.equal(deriveLegalWireStatus(failed, now, 180_000), "delayed");
});

test("reader filterFeed can exclude unchecked Daily Brief items while keeping defaults", async () => {
	const source = makeDailyBriefSource({
		"data-2026-12-19.json": {
			generado: "2026-12-19T18:30:00+01:00",
			reg: [
				makeItem("https://example.org/keep"),
				makeItem("https://example.org/unchecked"),
			],
		},
	});
	const reader = createDailyBriefLegalWireReader(source, {
		filterFeed: (feed) => ({
			...feed,
			items: feed.items.filter((item) => item.url !== "https://example.org/unchecked"),
		}),
	});
	const result = await reader();
	assert.equal(result.ok, true);
	assert.deepEqual(result.items.map((item) => item.url), ["https://example.org/keep"]);
	assert.equal(result.freshnessAtMs, Date.parse("2026-12-19T18:30:00+01:00"));
});
