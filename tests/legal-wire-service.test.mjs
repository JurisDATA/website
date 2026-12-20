import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseLegalWireConfig } from "../src/lib/legal-wire/config.ts";
import { deriveLegalWireStatus } from "../src/lib/legal-wire/status.ts";
import {
	createLegalWireService,
	offlineLegalWireSnapshot,
	toPublicLegalWireSnapshot,
} from "../src/lib/legal-wire/service.ts";

const fixture = JSON.parse(
	readFileSync(new URL("./fixtures/legal-wire-scanner-response.json", import.meta.url), "utf8"),
);
const T0 = Date.parse("2026-12-20T18:00:00.000Z");
const SECRET_TOKEN = "super-secret-scanner-token";
const SECRET_SCANNER_URL = "https://user:pass@scanner.example.test/feed?apikey=query-secret";

function makeConfig(overrides = {}) {
	return parseLegalWireConfig({
		LEGAL_WIRE_SCANNER_URL: SECRET_SCANNER_URL,
		LEGAL_WIRE_SCANNER_TOKEN: SECRET_TOKEN,
		LEGAL_WIRE_REFRESH_INTERVAL_MS: "60000",
		LEGAL_WIRE_FRESHNESS_THRESHOLD_MS: "180000",
		...overrides,
	});
}

function jsonResponse(data, init = {}) {
	return new Response(JSON.stringify(data), {
		status: init.status ?? 200,
		headers: { "Content-Type": "application/json", "x-scanner-secret": "header-secret" },
	});
}

function assertNoSecrets(snapshot, extraSecrets = []) {
	const text = JSON.stringify(snapshot);
	for (const secret of [
		SECRET_TOKEN,
		"query-secret",
		"header-secret",
		"raw-scanner-payload-field",
		"internalScore",
		"user:pass",
		"scanner.example.test",
		...extraSecrets,
	]) {
		assert.equal(text.includes(secret), false, `snapshot leaked ${secret}`);
	}
}

test("unconfigured scanner never calls fetch and reports offline failure metadata", async () => {
	let calls = 0;
	const config = parseLegalWireConfig({});
	const service = createLegalWireService({
		config,
		now: () => T0,
		fetchImpl: async () => {
			calls += 1;
			return jsonResponse(fixture);
		},
	});
	const snapshot = await service.getSnapshot();
	assert.equal(calls, 0);
	assert.deepEqual(snapshot, { items: [], lastSuccessfulAt: null, lastAttemptFailed: true });
	assert.equal(
		deriveLegalWireStatus(snapshot, T0, config.freshnessThresholdMs),
		"offline",
	);
	assert.equal(JSON.stringify(snapshot).includes("scanner"), false);
});

test("successful fetch normalizes, whitelists fields, and caches for the refresh interval", async () => {
	let calls = 0;
	let now = T0;
	let authHeader = null;
	const config = makeConfig();
	const service = createLegalWireService({
		config,
		now: () => now,
		fetchImpl: async (_url, init) => {
			calls += 1;
			authHeader = init.headers.Authorization;
			return jsonResponse(fixture);
		},
	});

	const first = await service.getSnapshot();
	assert.equal(calls, 1);
	assert.equal(authHeader, `Bearer ${SECRET_TOKEN}`);
	assert.equal(first.lastSuccessfulAt, new Date(T0).toISOString());
	assert.equal(first.lastAttemptFailed, false);
	assert.deepEqual(
		first.items.map((item) => item.id),
		["wire-003", "wire-002", "wire-001"],
	);
	assertNoSecrets(first);
	for (const item of first.items) {
		assert.deepEqual(
			Object.keys(item).every((key) =>
				["id", "title", "url", "publishedAt", "source", "summary"].includes(key),
			),
			true,
		);
	}
	assert.equal(
		deriveLegalWireStatus(first, now, config.freshnessThresholdMs),
		"live",
	);

	now += config.refreshIntervalMs - 1;
	const cached = await service.getSnapshot();
	assert.equal(calls, 1);
	assert.deepEqual(cached, first);

	now += 1;
	await service.getSnapshot();
	assert.equal(calls, 2);
});

test("coalesces concurrent scanner fetches into one request", async () => {
	let calls = 0;
	let resolveFetch;
	const pending = new Promise((resolve) => {
		resolveFetch = resolve;
	});
	const service = createLegalWireService({
		config: makeConfig(),
		now: () => T0,
		fetchImpl: async () => {
			calls += 1;
			return pending;
		},
	});

	const first = service.getSnapshot();
	const second = service.getSnapshot();
	const third = service.getSnapshot();
	assert.equal(calls, 1);
	resolveFetch(jsonResponse(fixture));
	const [a, b, c] = await Promise.all([first, second, third]);
	assert.equal(calls, 1);
	assert.deepEqual(a, b);
	assert.deepEqual(b, c);
});

test("HTTP error returns 200-safe offline metadata without leaking token, URL, or raw body", async () => {
	const service = createLegalWireService({
		config: makeConfig(),
		now: () => T0,
		fetchImpl: async () =>
			new Response(
				JSON.stringify({
					error: `upstream failed with ${SECRET_TOKEN}`,
					url: SECRET_SCANNER_URL,
				}),
				{ status: 503, headers: { "x-scanner-secret": "header-secret" } },
			),
	});
	const snapshot = await service.getSnapshot();
	assert.deepEqual(snapshot, { items: [], lastSuccessfulAt: null, lastAttemptFailed: true });
	assertNoSecrets(snapshot, ["upstream failed", "503"]);
});

test("bad JSON fails safely and does not leak raw response text", async () => {
	const service = createLegalWireService({
		config: makeConfig(),
		now: () => T0,
		fetchImpl: async () =>
			new Response(`not json ${SECRET_TOKEN} raw-secret-body`, {
				status: 200,
				headers: { "Content-Type": "application/json" },
			}),
	});
	const snapshot = await service.getSnapshot();
	assert.deepEqual(snapshot, { items: [], lastSuccessfulAt: null, lastAttemptFailed: true });
	assertNoSecrets(snapshot, ["raw-secret-body", "not json"]);
});

test("timeout aborts a hanging scanner fetch and returns failure metadata", async () => {
	let calls = 0;
	const service = createLegalWireService({
		config: makeConfig(),
		now: () => T0,
		requestTimeoutMs: 25,
		fetchImpl: async (_url, init) => {
			calls += 1;
			return new Promise((_resolve, reject) => {
				init.signal.addEventListener("abort", () => reject(new Error("aborted")));
			});
		},
	});
	const started = Date.now();
	const snapshot = await service.getSnapshot();
	const elapsed = Date.now() - started;
	assert.equal(calls, 1);
	assert.deepEqual(snapshot, { items: [], lastSuccessfulAt: null, lastAttemptFailed: true });
	assert.ok(elapsed >= 15, `expected timeout wait, got ${elapsed}ms`);
	assert.ok(elapsed < 1000, `timeout took too long: ${elapsed}ms`);
});

test("timeout also resolves when mocked fetch ignores abort signal", async () => {
	const service = createLegalWireService({
		config: makeConfig(),
		now: () => T0,
		requestTimeoutMs: 20,
		fetchImpl: () => new Promise(() => {}),
	});
	const snapshot = await service.getSnapshot();
	assert.deepEqual(snapshot, { items: [], lastSuccessfulAt: null, lastAttemptFailed: true });
});

test("failed refresh keeps last good cached snapshot and marks failure", async () => {
	let now = T0;
	let calls = 0;
	const config = makeConfig();
	const service = createLegalWireService({
		config,
		now: () => now,
		fetchImpl: async () => {
			calls += 1;
			if (calls === 1) return jsonResponse(fixture);
			throw new Error(`network failure ${SECRET_TOKEN}`);
		},
	});

	const good = await service.getSnapshot();
	assert.equal(good.items.length, 3);
	assert.equal(calls, 1);

	// Advance past refresh interval but still fresh per freshness threshold.
	now += config.refreshIntervalMs + 1;
	const failedFresh = await service.getSnapshot();
	assert.equal(calls, 2);
	assert.deepEqual(failedFresh.items, good.items);
	assert.equal(failedFresh.lastSuccessfulAt, good.lastSuccessfulAt);
	assert.equal(failedFresh.lastAttemptFailed, true);
	assert.equal(
		deriveLegalWireStatus(failedFresh, now, config.freshnessThresholdMs),
		"reconnecting",
	);
	assertNoSecrets(failedFresh);

	// Next call within the retry interval should not hammer the scanner.
	now += 1000;
	const throttled = await service.getSnapshot();
	assert.equal(calls, 2);
	assert.deepEqual(throttled, failedFresh);

	// Advance beyond freshness threshold and fail again: cached stale data stays, status Delayed.
	now += config.freshnessThresholdMs + config.refreshIntervalMs;
	const stale = await service.getSnapshot();
	assert.equal(calls, 3);
	assert.deepEqual(stale.items, good.items);
	assert.equal(stale.lastSuccessfulAt, good.lastSuccessfulAt);
	assert.equal(stale.lastAttemptFailed, true);
	assert.equal(
		deriveLegalWireStatus(stale, now, config.freshnessThresholdMs),
		"delayed",
	);
});

test("toPublicLegalWireSnapshot whitelists malformed/extended snapshot input", () => {
	const snapshot = toPublicLegalWireSnapshot({
		items: [
			{
				id: "a",
				title: "T",
				url: "https://example.org",
				publishedAt: "2026-12-20T00:00:00.000Z",
				source: "S",
				summary: "Sum",
				token: "leak",
			},
		],
		lastSuccessfulAt: "2026-12-20T00:00:00.000Z",
		lastAttemptFailed: false,
		raw: "leak",
	});
	assert.deepEqual(Object.keys(snapshot).sort(), [
		"items",
		"lastAttemptFailed",
		"lastSuccessfulAt",
	]);
	assert.deepEqual(Object.keys(snapshot.items[0]).sort(), [
		"id",
		"publishedAt",
		"source",
		"summary",
		"title",
		"url",
	]);
	assert.equal(JSON.stringify(snapshot).includes("leak"), false);
	assert.deepEqual(offlineLegalWireSnapshot(), {
		items: [],
		lastSuccessfulAt: null,
		lastAttemptFailed: true,
	});
});
