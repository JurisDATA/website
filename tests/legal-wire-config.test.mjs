import test from "node:test";
import assert from "node:assert/strict";
import {
	getLegalWireConfig,
	isValidHttpUrl,
	LEGAL_WIRE_DEFAULTS,
	parseLegalWireConfig,
	toPublicLegalWireConfig,
} from "../src/lib/legal-wire/config.ts";

test("defaults apply when env vars are unset", () => {
	const config = parseLegalWireConfig({});
	assert.equal(config.tickerPosition, "bottom");
	assert.equal(config.previewCount, 5);
	assert.equal(config.refreshIntervalMs, 60000);
	assert.equal(config.freshnessThresholdMs, 180000);
	assert.equal(config.scannerUrl, null);
	assert.equal(config.scannerToken, null);
	assert.equal(config.newsletterUrl, null);
	assert.equal(config.source, "daily-brief");
	assert.equal(config.scannerConfigured, false);
	assert.equal(config.newsletterConfigured, false);
});

test("valid env values parse and expose configuration flags", () => {
	const config = parseLegalWireConfig({
		LEGAL_WIRE_TICKER_POSITION: "bottom",
		LEGAL_WIRE_PREVIEW_COUNT: "12",
		LEGAL_WIRE_REFRESH_INTERVAL_MS: "30000",
		LEGAL_WIRE_FRESHNESS_THRESHOLD_MS: "90000",
		LEGAL_WIRE_SCANNER_URL: "https://scanner.example.test/feed",
		LEGAL_WIRE_SCANNER_TOKEN: "server-only-token",
		LEGAL_WIRE_NEWSLETTER_URL: "https://example.org/newsletter",
	});
	assert.equal(config.tickerPosition, "bottom");
	assert.equal(config.previewCount, 12);
	assert.equal(config.refreshIntervalMs, 30000);
	assert.equal(config.freshnessThresholdMs, 90000);
	assert.equal(config.scannerUrl, "https://scanner.example.test/feed");
	assert.equal(config.scannerToken, "server-only-token");
	assert.equal(config.newsletterUrl, "https://example.org/newsletter");
	assert.equal(config.source, "scanner");
	assert.equal(config.scannerConfigured, true);
	assert.equal(config.newsletterConfigured, true);
});

test("ticker placement accepts only top/bottom with bottom fallback", () => {
	assert.equal(parseLegalWireConfig({ LEGAL_WIRE_TICKER_POSITION: "top" }).tickerPosition, "top");
	assert.equal(
		parseLegalWireConfig({ LEGAL_WIRE_TICKER_POSITION: "bottom" }).tickerPosition,
		"bottom",
	);
	assert.equal(
		parseLegalWireConfig({ LEGAL_WIRE_TICKER_POSITION: " BOTTOM " }).tickerPosition,
		"bottom",
	);
	for (const invalid of ["left", "fixed", "sticky", "bottom-overlay", "", undefined]) {
		assert.equal(
			parseLegalWireConfig({ LEGAL_WIRE_TICKER_POSITION: invalid }).tickerPosition,
			"bottom",
		);
	}
});

test("preview count requires a positive integer and falls back to 5", () => {
	assert.equal(parseLegalWireConfig({ LEGAL_WIRE_PREVIEW_COUNT: "1" }).previewCount, 1);
	assert.equal(parseLegalWireConfig({ LEGAL_WIRE_PREVIEW_COUNT: "25" }).previewCount, 25);
	for (const invalid of ["0", "-3", "2.5", "abc", "5px", "", undefined]) {
		assert.equal(
			parseLegalWireConfig({ LEGAL_WIRE_PREVIEW_COUNT: invalid }).previewCount,
			5,
		);
	}
});

test("refresh interval clamps to a 15000 ms minimum and falls back on invalid input", () => {
	assert.equal(
		parseLegalWireConfig({ LEGAL_WIRE_REFRESH_INTERVAL_MS: "15000" }).refreshIntervalMs,
		15000,
	);
	assert.equal(
		parseLegalWireConfig({ LEGAL_WIRE_REFRESH_INTERVAL_MS: "1000" }).refreshIntervalMs,
		15000,
	);
	assert.equal(
		parseLegalWireConfig({ LEGAL_WIRE_REFRESH_INTERVAL_MS: "0" }).refreshIntervalMs,
		60000,
	);
	assert.equal(
		parseLegalWireConfig({ LEGAL_WIRE_REFRESH_INTERVAL_MS: "-5000" }).refreshIntervalMs,
		60000,
	);
	assert.equal(
		parseLegalWireConfig({ LEGAL_WIRE_REFRESH_INTERVAL_MS: "soon" }).refreshIntervalMs,
		60000,
	);
	assert.equal(LEGAL_WIRE_DEFAULTS.minRefreshIntervalMs, 15000);
});

test("freshness threshold requires positive integer, else 180000", () => {
	assert.equal(
		parseLegalWireConfig({ LEGAL_WIRE_FRESHNESS_THRESHOLD_MS: "250000" }).freshnessThresholdMs,
		250000,
	);
	for (const invalid of ["0", "-1", "1.5", "never", "", undefined]) {
		assert.equal(
			parseLegalWireConfig({ LEGAL_WIRE_FRESHNESS_THRESHOLD_MS: invalid }).freshnessThresholdMs,
			180000,
		);
	}
});

test("scanner URL must be http(s); token stays server-only", () => {
	for (const invalid of [
		"ftp://scanner.example.test/feed",
		"javascript:alert(1)",
		"not a url",
		"",
		undefined,
	]) {
		const config = parseLegalWireConfig({ LEGAL_WIRE_SCANNER_URL: invalid });
		assert.equal(config.scannerUrl, null);
		assert.equal(config.source, "daily-brief");
		assert.equal(config.scannerConfigured, false);
	}
	const config = parseLegalWireConfig({
		LEGAL_WIRE_SCANNER_URL: "https://user:pass@scanner.example.test/feed?key=secret",
		LEGAL_WIRE_SCANNER_TOKEN: "token-secret",
	});
	assert.equal(config.source, "scanner");
	assert.equal(config.scannerConfigured, true);
	const publicConfig = toPublicLegalWireConfig(config);
	assert.equal(publicConfig.source, "scanner");
	assert.equal(publicConfig.scannerConfigured, true);
	const serialized = JSON.stringify(publicConfig);
	assert.equal("scannerUrl" in publicConfig, false);
	assert.equal("scannerToken" in publicConfig, false);
	assert.equal(serialized.includes("scanner.example.test"), false);
	assert.equal(serialized.includes("token-secret"), false);
	assert.equal(serialized.includes("key=secret"), false);
});

test("newsletter URL renders only for credential-free http(s) URLs", () => {
	for (const valid of ["https://example.org/news", "http://example.org/news"]) {
		const config = parseLegalWireConfig({ LEGAL_WIRE_NEWSLETTER_URL: valid });
		assert.equal(config.newsletterUrl, valid);
		assert.equal(config.newsletterConfigured, true);
	}
	for (const invalid of [
		"javascript:alert(1)",
		"mailto:hello@example.org",
		"https://user:pass@example.org/news",
		"/newsletter",
		"",
		undefined,
	]) {
		const config = parseLegalWireConfig({ LEGAL_WIRE_NEWSLETTER_URL: invalid });
		assert.equal(config.newsletterUrl, null);
		assert.equal(config.newsletterConfigured, false);
	}
});

test("NEWSLETTER_SIGNUP_URL alias works and LEGAL_WIRE_NEWSLETTER_URL wins", () => {
	const alias = parseLegalWireConfig({
		NEWSLETTER_SIGNUP_URL: "https://example.org/alias",
	});
	assert.equal(alias.newsletterUrl, "https://example.org/alias");
	const both = parseLegalWireConfig({
		NEWSLETTER_SIGNUP_URL: "https://example.org/alias",
		LEGAL_WIRE_NEWSLETTER_URL: "https://example.org/primary",
	});
	assert.equal(both.newsletterUrl, "https://example.org/primary");
});

test("isValidHttpUrl rejects credentials for public URLs", () => {
	assert.equal(isValidHttpUrl("https://example.org/path"), true);
	assert.equal(isValidHttpUrl("http://example.org/path"), true);
	assert.equal(isValidHttpUrl("ftp://example.org/path"), false);
	assert.equal(isValidHttpUrl("https://user:pass@example.org"), false);
	assert.equal(isValidHttpUrl("https://user:pass@example.org", { allowCredentials: true }), true);
	assert.equal(isValidHttpUrl(123), false);
});

test("getLegalWireConfig reads from process env safely", () => {
	const previous = process.env.LEGAL_WIRE_TICKER_POSITION;
	try {
		process.env.LEGAL_WIRE_TICKER_POSITION = "bottom";
		assert.equal(getLegalWireConfig().tickerPosition, "bottom");
	} finally {
		if (previous === undefined) delete process.env.LEGAL_WIRE_TICKER_POSITION;
		else process.env.LEGAL_WIRE_TICKER_POSITION = previous;
	}
});
