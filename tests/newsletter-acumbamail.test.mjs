import test from "node:test";
import assert from "node:assert/strict";
import {
	ACUMBAMAIL_DEFAULT_API_BASE_URL,
	ACUMBAMAIL_DEFAULT_LIST_ID,
	buildAddSubscriberUrl,
	getNewsletterConfig,
	parseNewsletterConfig,
} from "../src/lib/newsletter/config.ts";
import {
	handleNewsletterSubscription,
	NEWSLETTER_MAX_BODY_BYTES,
} from "../src/lib/newsletter/api.ts";
import { createMemoryRateLimiter } from "../src/lib/newsletter/rate-limit.ts";
import {
	hasExplicitNewsletterConsent,
	normalizeNewsletterEmail,
} from "../src/lib/newsletter/validation.ts";

const TEST_EMAIL = "owner-test@example.org";
const TEST_TOKEN = "acumbamail-secret-token-do-not-leak";
const UPSTREAM_SECRET = "upstream-secret-body-do-not-leak";
const API_URL = new URL("https://jurisdata.me/api/newsletter");

function makeConfig(overrides = {}) {
	return {
		authToken: TEST_TOKEN,
		listId: "1724702",
		apiBaseUrl: "https://acumbamail.example.test/api/1/",
		configured: true,
		...overrides,
	};
}

function wideLimiter() {
	return createMemoryRateLimiter({
		windowMs: 10 * 60 * 1000,
		maxPerKey: 1000,
		maxGlobal: 10000,
	});
}

function makeRequest({
	body = { email: TEST_EMAIL, consent: true, company_website: "" },
	method = "POST",
	headers = {},
	rawBody,
	forwardedIp = "203.0.113.10",
} = {}) {
	const finalHeaders = {
		"Content-Type": "application/json",
		Origin: "https://jurisdata.me",
		...(forwardedIp ? { "x-forwarded-for": forwardedIp } : {}),
		...headers,
	};
	const payload =
		method === "GET" || method === "HEAD"
			? undefined
			: rawBody !== undefined
				? rawBody
				: JSON.stringify(body);
	return {
		request: new Request(API_URL, { method, headers: finalHeaders, body: payload }),
		url: API_URL,
	};
}

function makeDeps(overrides = {}) {
	const calls = [];
	const logs = [];
	return {
		calls,
		logs,
		deps: {
			config: makeConfig(),
			rateLimiter: wideLimiter(),
			logError: (event, meta = {}) => logs.push({ event, meta }),
			fetchImpl: async (url, init) => {
				calls.push({ url: String(url), init });
				return new Response(UPSTREAM_SECRET, { status: 200 });
			},
			...overrides,
		},
	};
}

function assertNoSecrets(text) {
	for (const secret of [TEST_TOKEN, TEST_EMAIL, UPSTREAM_SECRET]) {
		assert.equal(text.includes(secret), false, `leaked ${secret}`);
	}
}

async function readJson(response) {
	return { status: response.status, headers: response.headers, data: await response.json() };
}

test("newsletter config defaults and validation", () => {
	const defaults = parseNewsletterConfig({});
	assert.equal(defaults.authToken, null);
	assert.equal(defaults.listId, ACUMBAMAIL_DEFAULT_LIST_ID);
	assert.equal(defaults.listId, "1724702");
	assert.equal(defaults.apiBaseUrl, ACUMBAMAIL_DEFAULT_API_BASE_URL);
	assert.equal(defaults.configured, false);

	const tokenOnly = parseNewsletterConfig({ ACUMBAMAIL_AUTH_TOKEN: "  tok  " });
	assert.equal(tokenOnly.authToken, "tok");
	assert.equal(tokenOnly.listId, "1724702");
	assert.equal(tokenOnly.configured, true);

	const custom = parseNewsletterConfig({
		ACUMBAMAIL_AUTH_TOKEN: "tok",
		ACUMBAMAIL_LIST_ID: "999123",
		ACUMBAMAIL_API_BASE_URL: "http://127.0.0.1:4567/api/1",
	});
	assert.equal(custom.listId, "999123");
	assert.equal(custom.apiBaseUrl, "http://127.0.0.1:4567/api/1");
	assert.equal(custom.configured, true);

	for (const badList of ["abc", "-1", "12.3", "12 34"]) {
		const config = parseNewsletterConfig({
			ACUMBAMAIL_AUTH_TOKEN: "tok",
			ACUMBAMAIL_LIST_ID: badList,
		});
		assert.equal(config.listId, null);
		assert.equal(config.configured, false);
	}
	for (const badBase of [
		"ftp://example.org/api",
		"javascript:alert(1)",
		"https://user:pass@example.org/api",
		"https://stub.example/api/1/?x=1",
		"https://stub.example/api/1/#frag",
		"not a url",
	]) {
		const config = parseNewsletterConfig({
			ACUMBAMAIL_AUTH_TOKEN: "tok",
			ACUMBAMAIL_API_BASE_URL: badBase,
		});
		assert.equal(config.apiBaseUrl, null);
		assert.equal(config.configured, false);
	}
	assert.equal(
		buildAddSubscriberUrl("https://acumbamail.com/api/1/"),
		"https://acumbamail.com/api/1/addSubscriber/",
	);
	assert.equal(
		buildAddSubscriberUrl("http://127.0.0.1:4567/api/1"),
		"http://127.0.0.1:4567/api/1/addSubscriber/",
	);
});

test("getNewsletterConfig reads process env safely", () => {
	const previousToken = process.env.ACUMBAMAIL_AUTH_TOKEN;
	const previousList = process.env.ACUMBAMAIL_LIST_ID;
	try {
		process.env.ACUMBAMAIL_AUTH_TOKEN = "env-token";
		process.env.ACUMBAMAIL_LIST_ID = "12345";
		const config = getNewsletterConfig();
		assert.equal(config.authToken, "env-token");
		assert.equal(config.listId, "12345");
		assert.equal(config.configured, true);
	} finally {
		if (previousToken === undefined) delete process.env.ACUMBAMAIL_AUTH_TOKEN;
		else process.env.ACUMBAMAIL_AUTH_TOKEN = previousToken;
		if (previousList === undefined) delete process.env.ACUMBAMAIL_LIST_ID;
		else process.env.ACUMBAMAIL_LIST_ID = previousList;
	}
});

test("email and explicit consent validation", () => {
	for (const valid of [
		"owner@example.org",
		"  owner+tag@sub.example.co  ",
		"first.last+tag@example.org",
		"a@b.co",
	]) {
		const normalized = normalizeNewsletterEmail(valid);
		assert.ok(normalized);
		assert.equal(normalized, valid.trim());
	}
	for (const invalid of [
		"",
		"   ",
		"not-an-email",
		"a@b",
		"a@b.",
		"a@@b.co",
		"a b@example.org",
		"a@example\n.org",
		".owner@example.org",
		"owner.@example.org",
		"own..er@example.org",
		"a".repeat(65) + "@example.org",
		"a@example.org".padEnd(255, "x"),
		null,
		undefined,
		123,
	]) {
		assert.equal(normalizeNewsletterEmail(invalid), null);
	}
	assert.equal(hasExplicitNewsletterConsent(true), true);
	for (const invalid of [false, "true", 1, null, undefined, {}]) {
		assert.equal(hasExplicitNewsletterConsent(invalid), false);
	}
});

test("memory rate limiter enforces per-key and global limits with retry-after", () => {
	const limiter = createMemoryRateLimiter({
		windowMs: 60_000,
		maxPerKey: 2,
		maxGlobal: 3,
	});
	assert.equal(limiter.check("ip-a", 1_000_000).allowed, true);
	assert.equal(limiter.check("ip-a", 1_000_000).allowed, true);
	const keyDenied = limiter.check("ip-a", 1_000_000);
	assert.equal(keyDenied.allowed, false);
	assert.equal(keyDenied.retryAfterSeconds, 60);
	assert.equal(limiter.check("ip-b", 1_000_000).allowed, true);
	const globalDenied = limiter.check("ip-c", 1_000_000);
	assert.equal(globalDenied.allowed, false);
	assert.equal(globalDenied.retryAfterSeconds, 60);
	// Partial-window wait rounds up, and the exact boundary releases the key.
	const partial = limiter.check("ip-a", 1_030_500);
	assert.equal(partial.allowed, false);
	assert.equal(partial.retryAfterSeconds, 30);
	const near = limiter.check("ip-a", 1_059_001);
	assert.equal(near.retryAfterSeconds, 1);
	assert.equal(limiter.check("ip-a", 1_060_000).allowed, true);
});

test("rate limiter validates maxKeys and keeps active keys when evicting", () => {
	for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
		assert.throws(
			() =>
				createMemoryRateLimiter({
					windowMs: 60_000,
					maxPerKey: 2,
					maxGlobal: 10,
					maxKeys: bad,
				}),
			TypeError,
		);
	}
	const limiter = createMemoryRateLimiter({
		windowMs: 60_000,
		maxPerKey: 2,
		maxGlobal: 100,
		maxKeys: 2,
	});
	assert.equal(limiter.check("a", 1_000).allowed, true);
	assert.equal(limiter.check("b", 1_001).allowed, true);
	assert.equal(limiter.check("a", 1_002).allowed, true);
	// Adding "c" evicts the least-recently-used key ("b"), not active "a".
	assert.equal(limiter.check("c", 1_003).allowed, true);
	const activeDenied = limiter.check("a", 1_004);
	assert.equal(activeDenied.allowed, false);
	assert.equal(activeDenied.retryAfterSeconds, 60);
	// Key churn remains bounded and evicted keys start with a fresh bucket.
	assert.equal(limiter.check("d", 1_005).allowed, true);
	assert.equal(limiter.check("e", 1_006).allowed, true);
	assert.equal(limiter.check("f", 1_007).allowed, true);
});

test("valid POST calls Acumbamail addSubscriber with double opt-in and generic response", async () => {
	const { request, url } = makeRequest();
	const { deps, calls, logs } = makeDeps();
	const response = await handleNewsletterSubscription(request, url, deps);
	const result = await readJson(response);
	assert.equal(result.status, 200);
	assert.deepEqual(result.data, { ok: true, status: "accepted" });
	assert.equal(result.headers.get("cache-control"), "no-store");
	assert.equal(result.headers.get("content-type"), "application/json; charset=utf-8");
	assert.equal(calls.length, 1);
	assert.equal(calls[0].url, "https://acumbamail.example.test/api/1/addSubscriber/");
	assert.equal(calls[0].init.method, "POST");
	assert.equal(calls[0].init.headers["Content-Type"], "application/x-www-form-urlencoded");
	const form = new URLSearchParams(calls[0].init.body);
	assert.equal(form.get("auth_token"), TEST_TOKEN);
	assert.equal(form.get("list_id"), "1724702");
	assert.equal(form.get("merge_fields[email]"), TEST_EMAIL);
	assert.equal(form.get("double_optin"), "1");
	assert.equal(form.get("update_subscriber"), "1");
	assert.equal(form.get("response_type"), "json");
	assertNoSecrets(JSON.stringify(result.data));
	assertNoSecrets(JSON.stringify(logs));
});

test("upstream 201 is accepted too", async () => {
	const { request, url } = makeRequest();
	const { deps } = makeDeps({
		fetchImpl: async () => new Response("created", { status: 201 }),
	});
	const response = await handleNewsletterSubscription(request, url, deps);
	assert.equal(response.status, 200);
	assert.deepEqual(await response.json(), { ok: true, status: "accepted" });
});

test("upstream response bodies are canceled on every status branch", async () => {
	for (const upstreamStatus of [200, 201, 400, 401, 429, 500]) {
		let canceled = false;
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(new TextEncoder().encode(UPSTREAM_SECRET));
			},
			cancel() {
				canceled = true;
			},
		});
		const { request, url } = makeRequest();
		const { deps } = makeDeps({
			fetchImpl: async () => new Response(stream, { status: upstreamStatus }),
		});
		const result = await readJson(
			await handleNewsletterSubscription(request, url, deps),
		);
		assert.equal(canceled, true, `status ${upstreamStatus} body not canceled`);
		assertNoSecrets(JSON.stringify(result.data));
	}
});

test("urlencoded form fallback works and returns safe HTML pages", async () => {
	function formRequest(fields = { email: TEST_EMAIL, consent: "yes", company_website: "" }) {
		return makeRequest({
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			rawBody: new URLSearchParams(fields).toString(),
		});
	}

	const successPayload = formRequest();
	const successDeps = makeDeps();
	const successResponse = await handleNewsletterSubscription(
		successPayload.request,
		successPayload.url,
		successDeps.deps,
	);
	const successHtml = await successResponse.text();
	assert.equal(successResponse.status, 200);
	assert.match(successResponse.headers.get("content-type"), /^text\/html/);
	assert.equal(successResponse.headers.get("cache-control"), "no-store");
	assert.match(successResponse.headers.get("content-security-policy"), /default-src 'none'/);
	assert.match(successHtml, /Revisa tu correo y confirma tu suscripción\./);
	assertNoSecrets(successHtml + JSON.stringify(successDeps.logs));
	assert.equal(successDeps.calls.length, 1);
	const upstreamForm = new URLSearchParams(successDeps.calls[0].init.body);
	assert.equal(upstreamForm.get("merge_fields[email]"), TEST_EMAIL);
	assert.equal(upstreamForm.get("double_optin"), "1");

	for (const [fields, expectedPattern] of [
		[{ email: "bad", consent: "yes" }, /correo electrónico válido/],
		[{ email: TEST_EMAIL }, /consentimiento/],
	]) {
		const payload = formRequest(fields);
		const { deps, calls, logs } = makeDeps();
		const response = await handleNewsletterSubscription(payload.request, payload.url, deps);
		const html = await response.text();
		assert.equal(response.status, 400);
		assert.match(response.headers.get("content-type"), /^text\/html/);
		assert.match(html, expectedPattern);
		assert.equal(calls.length, 0);
		assertNoSecrets(html + JSON.stringify(logs));
	}

	const missingConfigPayload = formRequest();
	const missingConfig = makeDeps({ config: parseNewsletterConfig({}) });
	const missingConfigResponse = await handleNewsletterSubscription(
		missingConfigPayload.request,
		missingConfigPayload.url,
		missingConfig.deps,
	);
	const missingConfigHtml = await missingConfigResponse.text();
	assert.equal(missingConfigResponse.status, 503);
	assert.match(missingConfigHtml, /No pudimos procesar tu suscripción/);
	assertNoSecrets(missingConfigHtml + JSON.stringify(missingConfig.logs));
});

test("client IP header precedence and missing-header fallback", async () => {
	const statusFor = async (deps, headers, forwardedIp = null) => {
		const payload = makeRequest({ headers, forwardedIp });
		const response = await handleNewsletterSubscription(
			payload.request,
			payload.url,
			deps.deps,
		);
		return response.status;
	};

	const realIpDeps = makeDeps({
		rateLimiter: createMemoryRateLimiter({ windowMs: 60_000, maxPerKey: 1, maxGlobal: 10 }),
	});
	assert.equal(
		await statusFor(realIpDeps, {
			"x-real-ip": "198.51.100.1",
			"x-forwarded-for": "203.0.113.10",
		}),
		200,
	);
	assert.equal(
		await statusFor(realIpDeps, {
			"x-real-ip": "198.51.100.1",
			"x-forwarded-for": "203.0.113.11",
		}),
		429,
	);
	assert.equal(
		await statusFor(realIpDeps, {
			"x-real-ip": "198.51.100.2",
			"x-forwarded-for": "203.0.113.10",
		}),
		200,
	);

	const forwardedDeps = makeDeps({
		rateLimiter: createMemoryRateLimiter({ windowMs: 60_000, maxPerKey: 1, maxGlobal: 10 }),
	});
	assert.equal(
		await statusFor(forwardedDeps, { "x-forwarded-for": "203.0.113.10, 10.0.0.1" }),
		200,
	);
	assert.equal(
		await statusFor(forwardedDeps, { "x-forwarded-for": "203.0.113.10, 10.0.0.2" }),
		429,
	);
	assert.equal(
		await statusFor(forwardedDeps, { "x-forwarded-for": "203.0.113.11, 10.0.0.1" }),
		200,
	);

	const unknownDeps = makeDeps({
		rateLimiter: createMemoryRateLimiter({ windowMs: 60_000, maxPerKey: 1, maxGlobal: 10 }),
	});
	assert.equal(await statusFor(unknownDeps, {}), 200);
	assert.equal(await statusFor(unknownDeps, {}), 429);
	assert.equal(await statusFor(unknownDeps, { "x-real-ip": "198.51.100.9" }), 200);
});

test("upstream error statuses map to generic non-leaking responses", async () => {
	const cases = [
		{ upstream: 400, expectedStatus: 400, expectedError: "invalid_input", event: null },
		{
			upstream: 401,
			expectedStatus: 503,
			expectedError: "service_unavailable",
			event: "newsletter_upstream_auth_failed",
		},
		{ upstream: 429, expectedStatus: 429, expectedError: "rate_limited", event: null },
		{
			upstream: 500,
			expectedStatus: 503,
			expectedError: "service_unavailable",
			event: "newsletter_upstream_error",
		},
	];
	for (const entry of cases) {
		const { request, url } = makeRequest();
		const { deps, logs } = makeDeps({
			fetchImpl: async () => new Response(UPSTREAM_SECRET, { status: entry.upstream }),
		});
		const response = await handleNewsletterSubscription(request, url, deps);
		const result = await readJson(response);
		assert.equal(result.status, entry.expectedStatus);
		assert.deepEqual(result.data, { ok: false, error: entry.expectedError });
		if (entry.upstream === 429) {
			assert.equal(result.headers.get("retry-after"), "60");
		}
		if (entry.event) {
			assert.equal(logs.length, 1);
			assert.equal(logs[0].event, entry.event);
			assert.deepEqual(logs[0].meta, { status: entry.upstream });
		} else {
			assert.equal(logs.length, 0);
		}
		assertNoSecrets(JSON.stringify(result.data) + JSON.stringify(logs));
	}
});

test("upstream timeout and network errors fail closed generically", async () => {
	let aborted = false;
	const timeoutDeps = makeDeps({
		requestTimeoutMs: 20,
		fetchImpl: async (_url, init) =>
			new Promise((_, reject) => {
				init.signal.addEventListener("abort", () => {
					aborted = true;
					reject(new Error(`aborted ${TEST_TOKEN} ${TEST_EMAIL}`));
				});
			}),
	});
	const timeoutPayload = makeRequest();
	const timeoutResponse = await handleNewsletterSubscription(
		timeoutPayload.request,
		timeoutPayload.url,
		timeoutDeps.deps,
	);
	const timeoutResult = await readJson(timeoutResponse);
	assert.equal(aborted, true);
	assert.equal(timeoutResult.status, 503);
	assert.deepEqual(timeoutResult.data, { ok: false, error: "service_unavailable" });
	assert.equal(timeoutDeps.logs[0].event, "newsletter_upstream_timeout");
	assertNoSecrets(JSON.stringify(timeoutResult.data) + JSON.stringify(timeoutDeps.logs));

	const networkDeps = makeDeps({
		fetchImpl: async () => {
			throw new Error(`network ${TEST_TOKEN} ${TEST_EMAIL}`);
		},
	});
	const networkPayload = makeRequest();
	const networkResponse = await handleNewsletterSubscription(
		networkPayload.request,
		networkPayload.url,
		networkDeps.deps,
	);
	const networkResult = await readJson(networkResponse);
	assert.equal(networkResult.status, 503);
	assert.deepEqual(networkResult.data, { ok: false, error: "service_unavailable" });
	assert.equal(networkDeps.logs[0].event, "newsletter_upstream_network_error");
	assertNoSecrets(JSON.stringify(networkResult.data) + JSON.stringify(networkDeps.logs));
});

test("missing config fails closed without calling upstream or leaking env", async () => {
	const { request, url } = makeRequest();
	const { deps, calls, logs } = makeDeps({
		config: parseNewsletterConfig({}),
	});
	const response = await handleNewsletterSubscription(request, url, deps);
	const result = await readJson(response);
	assert.equal(result.status, 503);
	assert.deepEqual(result.data, { ok: false, error: "service_unavailable" });
	assert.equal(calls.length, 0);
	assert.equal(logs[0].event, "newsletter_config_missing");
	assert.equal(JSON.stringify(result.data).includes("ACUMBAMAIL"), false);
	assertNoSecrets(JSON.stringify(result.data) + JSON.stringify(logs));

	const invalidListDeps = makeDeps({
		config: parseNewsletterConfig({
			ACUMBAMAIL_AUTH_TOKEN: TEST_TOKEN,
			ACUMBAMAIL_LIST_ID: "bad",
		}),
	});
	const invalidListPayload = makeRequest();
	const invalidListResponse = await handleNewsletterSubscription(
		invalidListPayload.request,
		invalidListPayload.url,
		invalidListDeps.deps,
	);
	assert.equal(invalidListResponse.status, 503);
	assert.equal(invalidListDeps.calls.length, 0);
});

test("invalid email and missing/false consent are rejected before upstream", async () => {
	for (const email of ["", "not-an-email", "a@b", "a".repeat(65) + "@example.org", 123]) {
		const { request, url } = makeRequest({ body: { email, consent: true } });
		const { deps, calls, logs } = makeDeps();
		const response = await handleNewsletterSubscription(request, url, deps);
		const result = await readJson(response);
		assert.equal(result.status, 400);
		assert.deepEqual(result.data, { ok: false, error: "invalid_email" });
		assert.equal(calls.length, 0);
		assertNoSecrets(JSON.stringify(result.data) + JSON.stringify(logs));
	}
	for (const consent of [false, undefined, "true", 1, null]) {
		const { request, url } = makeRequest({
			body: { email: TEST_EMAIL, consent, company_website: "" },
		});
		const { deps, calls } = makeDeps();
		const response = await handleNewsletterSubscription(request, url, deps);
		const result = await readJson(response);
		assert.equal(result.status, 400);
		assert.deepEqual(result.data, { ok: false, error: "consent_required" });
		assert.equal(calls.length, 0);
	}
});

test("honeypot silently accepts without calling upstream", async () => {
	const { request, url } = makeRequest({
		body: { email: TEST_EMAIL, consent: true, company_website: "https://spam.example" },
	});
	const { deps, calls } = makeDeps();
	const response = await handleNewsletterSubscription(request, url, deps);
	const result = await readJson(response);
	assert.equal(result.status, 200);
	assert.deepEqual(result.data, { ok: true, status: "accepted" });
	assert.equal(calls.length, 0);
});

test("request guards: method, origin, content-type, body size, invalid JSON", async () => {
	const getPayload = makeRequest({ method: "GET" });
	const getDeps = makeDeps();
	const getResponse = await handleNewsletterSubscription(
		getPayload.request,
		getPayload.url,
		getDeps.deps,
	);
	assert.equal(getResponse.status, 405);
	assert.equal(getResponse.headers.get("allow"), "POST");
	assert.equal(getDeps.calls.length, 0);

	const crossOriginPayload = makeRequest({
		headers: { Origin: "https://evil.example" },
	});
	const crossOriginDeps = makeDeps();
	const crossOriginResponse = await handleNewsletterSubscription(
		crossOriginPayload.request,
		crossOriginPayload.url,
		crossOriginDeps.deps,
	);
	assert.equal(crossOriginResponse.status, 403);
	assert.equal(crossOriginDeps.calls.length, 0);

	// Behind nginx, Astro's request URL can fall back to an internal localhost
	// origin; the public Host + X-Forwarded-Proto still match the browser Origin.
	const proxyDeps = makeDeps();
	const proxyRequest = new Request("http://localhost:4321/api/newsletter", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Origin: "https://jurisdata.me",
			Host: "jurisdata.me",
			"X-Forwarded-Proto": "https",
			"x-forwarded-for": "203.0.113.10",
		},
		body: JSON.stringify({ email: TEST_EMAIL, consent: true, company_website: "" }),
	});
	const proxyResponse = await handleNewsletterSubscription(
		proxyRequest,
		new URL("http://localhost:4321/api/newsletter"),
		proxyDeps.deps,
	);
	assert.equal(proxyResponse.status, 200);
	assert.equal(proxyDeps.calls.length, 1);

	const badTypePayload = makeRequest({ headers: { "Content-Type": "text/plain" } });
	const badTypeDeps = makeDeps();
	const badTypeResponse = await handleNewsletterSubscription(
		badTypePayload.request,
		badTypePayload.url,
		badTypeDeps.deps,
	);
	assert.equal(badTypeResponse.status, 415);
	assert.equal(badTypeDeps.calls.length, 0);

	const hugeBody = JSON.stringify({
		email: TEST_EMAIL,
		consent: true,
		padding: "x".repeat(NEWSLETTER_MAX_BODY_BYTES),
	});
	const hugePayload = makeRequest({ rawBody: hugeBody });
	const hugeDeps = makeDeps();
	const hugeResponse = await handleNewsletterSubscription(
		hugePayload.request,
		hugePayload.url,
		hugeDeps.deps,
	);
	assert.equal(hugeResponse.status, 413);
	assert.equal(hugeDeps.calls.length, 0);

	const badJsonPayload = makeRequest({ rawBody: "{" });
	const badJsonDeps = makeDeps();
	const badJsonResponse = await handleNewsletterSubscription(
		badJsonPayload.request,
		badJsonPayload.url,
		badJsonDeps.deps,
	);
	assert.equal(badJsonResponse.status, 400);
	assert.deepEqual(await badJsonResponse.json(), { ok: false, error: "invalid_json" });

	const arrayPayload = makeRequest({ rawBody: "[]" });
	const arrayDeps = makeDeps();
	const arrayResponse = await handleNewsletterSubscription(
		arrayPayload.request,
		arrayPayload.url,
		arrayDeps.deps,
	);
	assert.equal(arrayResponse.status, 400);
	assert.deepEqual(await arrayResponse.json(), { ok: false, error: "invalid_input" });
});

test("rate limiting returns 429 with Retry-After without calling upstream", async () => {
	const limiter = createMemoryRateLimiter({
		windowMs: 60_000,
		maxPerKey: 2,
		maxGlobal: 10,
	});
	const { deps, calls } = makeDeps({
		rateLimiter: limiter,
		now: () => 2_000_000,
	});
	for (let index = 0; index < 2; index += 1) {
		const payload = makeRequest();
		const response = await handleNewsletterSubscription(payload.request, payload.url, deps);
		assert.equal(response.status, 200);
	}
	const blockedPayload = makeRequest();
	const blockedResponse = await handleNewsletterSubscription(
		blockedPayload.request,
		blockedPayload.url,
		deps,
	);
	const blockedResult = await readJson(blockedResponse);
	assert.equal(blockedResult.status, 429);
	assert.deepEqual(blockedResult.data, { ok: false, error: "rate_limited" });
	assert.ok(Number(blockedResult.headers.get("retry-after")) >= 1);
	assert.equal(calls.length, 2);

	const otherIpPayload = makeRequest({
		headers: { "x-forwarded-for": "203.0.113.99" },
	});
	const otherIpResponse = await handleNewsletterSubscription(
		otherIpPayload.request,
		otherIpPayload.url,
		deps,
	);
	assert.equal(otherIpResponse.status, 200);
});
