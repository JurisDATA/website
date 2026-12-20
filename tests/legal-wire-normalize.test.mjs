import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
	extractRawScannerItems,
	mapRawScannerItem,
	buildScannerRequestHeaders,
} from "../src/lib/legal-wire/adapter.ts";
import {
	MAX_LEGAL_WIRE_ITEMS,
	normalizeLegalWirePayload,
	toPlainTextSummary,
	toPublicLegalWireItem,
} from "../src/lib/legal-wire/normalize.ts";

const fixture = JSON.parse(
	readFileSync(new URL("./fixtures/legal-wire-scanner-response.json", import.meta.url), "utf8"),
);
const PUBLIC_FIELDS = ["id", "publishedAt", "source", "summary", "title", "url"];

test("normalizes fixture: drops malformed entries, dedupes by id, sorts newest first", () => {
	const items = normalizeLegalWirePayload(fixture);
	assert.deepEqual(
		items.map((item) => item.id),
		["wire-003", "wire-002", "wire-001"],
	);
	assert.equal(items[0].publishedAt, "2026-12-20T17:45:00.000Z");
	assert.equal(items[1].publishedAt, "2026-12-20T16:30:00.000Z");
	assert.equal(items[2].publishedAt, "2026-12-20T14:00:00.000Z");
	assert.equal(items[2].title, "First headline trimmed");
});

test("dedupe keeps the newest occurrence of a duplicate id", () => {
	const payload = {
		items: [
			{
				id: "same",
				title: "Older title",
				url: "https://example.org/old",
				publishedAt: "2026-12-20T09:00:00Z",
				source: "Source",
			},
			{
				id: "same",
				title: "Newer title",
				url: "https://example.org/new",
				publishedAt: "2026-12-21T09:00:00Z",
				source: "Source",
			},
		],
	};
	const items = normalizeLegalWirePayload(payload);
	assert.equal(items.length, 1);
	assert.equal(items[0].title, "Newer title");
	assert.equal(items[0].url, "https://example.org/new");
});

test("optional summary is plain text, omitted when absent, and markup is stripped", () => {
	const items = normalizeLegalWirePayload(fixture);
	const first = items.find((item) => item.id === "wire-001");
	assert.equal(first.summary, "Plain summary text");
	const newest = items.find((item) => item.id === "wire-003");
	assert.equal("summary" in newest, false);
	assert.equal(toPlainTextSummary("<p>Hello</p><script>bad()</script><style>x{}</style> world"), "Hello world");
	assert.equal(toPlainTextSummary("   "), undefined);
	assert.equal(toPlainTextSummary(42), undefined);
});

test("public-field whitelist strips non-public scanner fields and raw payloads", () => {
	const items = normalizeLegalWirePayload(fixture);
	for (const item of items) {
		for (const key of Object.keys(item)) {
			assert.ok(PUBLIC_FIELDS.includes(key), `unexpected public field: ${key}`);
		}
		assert.equal(JSON.stringify(item).includes("rawPayload"), false);
		assert.equal(JSON.stringify(item).includes("internalScore"), false);
		assert.equal(JSON.stringify(item).includes("scanner-fixture-token"), false);
	}

	const polluted = {
		id: "whitelist",
		title: "Whitelist",
		url: "https://example.org/whitelist",
		publishedAt: "2026-12-20T12:00:00Z",
		source: "Source",
		summary: "Summary",
		token: "secret",
		raw: { nested: true },
		extra: 123,
	};
	const projected = toPublicLegalWireItem(polluted);
	assert.deepEqual(Object.keys(projected).sort(), PUBLIC_FIELDS);
	assert.equal(JSON.stringify(projected).includes("secret"), false);
});

test("URL validation accepts only credential-free http(s) URLs", () => {
	const base = {
		publishedAt: "2026-12-20T12:00:00Z",
		source: "Source",
		title: "Title",
	};
	const payload = {
		items: [
			{ ...base, id: "https", url: "https://example.org/ok" },
			{ ...base, id: "http", url: "http://example.org/ok" },
			{ ...base, id: "ftp", url: "ftp://example.org/file" },
			{ ...base, id: "js", url: "javascript:alert(1)" },
			{ ...base, id: "relative", url: "/relative/path" },
			{ ...base, id: "empty", url: "  " },
			{ ...base, id: "creds", url: "https://user:pass@example.org/x" },
			{ ...base, id: "missing" },
		],
	};
	const items = normalizeLegalWirePayload(payload);
	assert.deepEqual(
		items.map((item) => item.id).sort(),
		["http", "https"],
	);
});

test("requires non-empty id, title, source, and valid publishedAt", () => {
	const base = {
		url: "https://example.org/item",
		publishedAt: "2026-12-20T12:00:00Z",
		source: "Source",
		title: "Title",
	};
	const items = normalizeLegalWirePayload({
		items: [
			{ ...base, id: 123, title: "Numeric id is accepted" },
			{ ...base, id: "ok", title: "  ", source: "Source" },
			{ ...base, id: "ok2", title: "Title", source: "" },
			{ ...base, id: "ok3", title: "Title", publishedAt: "2026-99-99" },
			{ ...base, id: "ok4", title: "Title", publishedAt: "" },
			null,
			"not an object",
			42,
		],
	});
	assert.equal(items.length, 1);
	assert.equal(items[0].id, "123");
	assert.equal(items[0].title, "Numeric id is accepted");
});

test("accepts top-level array payloads and prefixed ISO dates normalize to ISO", () => {
	const items = normalizeLegalWirePayload([
		{
			id: "array-item",
			title: "Array payload",
			url: "https://example.org/array",
			publishedAt: "2026-12-20T16:30:00+00:00",
			source: "Source",
		},
	]);
	assert.equal(items.length, 1);
	assert.equal(items[0].publishedAt, "2026-12-20T16:30:00.000Z");
});

test("caps normalized items at MAX_LEGAL_WIRE_ITEMS and supports a limit option", () => {
	const many = {
		items: Array.from({ length: MAX_LEGAL_WIRE_ITEMS + 10 }, (_, index) => ({
			id: `item-${index}`,
			title: `Title ${index}`,
			url: `https://example.org/item-${index}`,
			publishedAt: new Date(Date.UTC(2026, 0, 1, 0, 0, index)).toISOString(),
			source: "Source",
		})),
	};
	assert.equal(normalizeLegalWirePayload(many).length, MAX_LEGAL_WIRE_ITEMS);
	const limited = normalizeLegalWirePayload(many, { limit: 3 });
	assert.equal(limited.length, 3);
	assert.equal(limited[0].id, `item-${MAX_LEGAL_WIRE_ITEMS + 9}`);
});

test("raw mapping is isolated and drops extra scanner keys", () => {
	const mapped = mapRawScannerItem({
		id: "a",
		title: "T",
		url: "https://example.org",
		publishedAt: "2026-12-20T12:00:00Z",
		source: "S",
		summary: "Sum",
		rawPayload: "secret",
		token: "secret",
	});
	assert.deepEqual(Object.keys(mapped).sort(), [
		"id",
		"publishedAt",
		"source",
		"summary",
		"title",
		"url",
	]);
	assert.equal(mapRawScannerItem(null), null);
	assert.deepEqual(extractRawScannerItems(fixture), fixture.items);
	assert.deepEqual(extractRawScannerItems([1, 2]), [1, 2]);
	assert.deepEqual(extractRawScannerItems({ data: [] }), []);
	assert.deepEqual(extractRawScannerItems(null), []);
});

test("scanner auth header builder keeps token server-side only", () => {
	assert.deepEqual(buildScannerRequestHeaders(null), { Accept: "application/json" });
	const withToken = buildScannerRequestHeaders("server-secret-token");
	assert.equal(withToken.Authorization, "Bearer server-secret-token");
	assert.deepEqual(buildScannerRequestHeaders(""), { Accept: "application/json" });
});
