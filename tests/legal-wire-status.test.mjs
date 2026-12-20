import test from "node:test";
import assert from "node:assert/strict";
import {
	deriveLegalWireStatus,
	LEGAL_WIRE_STATUS_LABELS,
	legalWireEmptyCopy,
	legalWireStatusDescription,
	legalWireStatusLabel,
	legalWireStatusNotice,
	legalWireTickerEmptyMessage,
} from "../src/lib/legal-wire/status.ts";

const NOW = Date.parse("2026-12-20T12:00:00.000Z");
const FRESHNESS = 180000;

function iso(offsetMs) {
	return new Date(NOW + offsetMs).toISOString();
}

test("Offline when no successful scanner snapshot is cached", () => {
	assert.equal(
		deriveLegalWireStatus({ lastSuccessfulAt: null, lastAttemptFailed: false }, NOW, FRESHNESS),
		"offline",
	);
	assert.equal(
		deriveLegalWireStatus({ lastSuccessfulAt: null, lastAttemptFailed: true }, NOW, FRESHNESS),
		"offline",
	);
	assert.equal(
		deriveLegalWireStatus({ lastSuccessfulAt: "not-a-date", lastAttemptFailed: false }, NOW, FRESHNESS),
		"offline",
	);
});

test("Live when cached data is fresh and latest refresh succeeded", () => {
	assert.equal(
		deriveLegalWireStatus(
			{ lastSuccessfulAt: iso(-30000), lastAttemptFailed: false },
			NOW,
			FRESHNESS,
		),
		"live",
	);
});

test("Reconnecting when cached data is fresh but latest poll/refresh failed", () => {
	assert.equal(
		deriveLegalWireStatus(
			{ lastSuccessfulAt: iso(-30000), lastAttemptFailed: true },
			NOW,
			FRESHNESS,
		),
		"reconnecting",
	);
});

test("Delayed when cached data is older than freshness threshold, even if refresh succeeded", () => {
	assert.equal(
		deriveLegalWireStatus(
			{ lastSuccessfulAt: iso(-FRESHNESS - 1), lastAttemptFailed: false },
			NOW,
			FRESHNESS,
		),
		"delayed",
	);
	assert.equal(
		deriveLegalWireStatus(
			{ lastSuccessfulAt: iso(-3600000), lastAttemptFailed: false },
			NOW,
			FRESHNESS,
		),
		"delayed",
	);
});

test("Delayed takes precedence over Reconnecting and stale is never Live", () => {
	const staleFailed = deriveLegalWireStatus(
		{ lastSuccessfulAt: iso(-FRESHNESS - 1), lastAttemptFailed: true },
		NOW,
		FRESHNESS,
	);
	assert.equal(staleFailed, "delayed");
	assert.notEqual(staleFailed, "live");
});

test("freshness boundary: age equal to threshold is still fresh", () => {
	assert.equal(
		deriveLegalWireStatus(
			{ lastSuccessfulAt: iso(-FRESHNESS), lastAttemptFailed: false },
			NOW,
			FRESHNESS,
		),
		"live",
	);
	assert.equal(
		deriveLegalWireStatus(
			{ lastSuccessfulAt: iso(-FRESHNESS), lastAttemptFailed: true },
			NOW,
			FRESHNESS,
		),
		"reconnecting",
	);
});

test("status labels match the required badge text", () => {
	assert.equal(LEGAL_WIRE_STATUS_LABELS.live, "Live");
	assert.equal(LEGAL_WIRE_STATUS_LABELS.reconnecting, "Reconnecting");
	assert.equal(LEGAL_WIRE_STATUS_LABELS.delayed, "Delayed");
	assert.equal(LEGAL_WIRE_STATUS_LABELS.offline, "Offline");
	for (const status of ["live", "reconnecting", "delayed", "offline"]) {
		assert.equal(legalWireStatusLabel(status), LEGAL_WIRE_STATUS_LABELS[status]);
		assert.ok(legalWireStatusDescription(status).length > 0);
	}
});

test("honest empty/notice copy for offline, reconnecting, delayed, live", () => {
	assert.match(legalWireTickerEmptyMessage("offline", false), /not configured/i);
	assert.match(legalWireTickerEmptyMessage("offline", true), /no snapshot/i);
	assert.equal(legalWireTickerEmptyMessage("live", true), "No headlines yet.");
	assert.match(legalWireEmptyCopy("offline", false).description, /configured/i);
	assert.equal(legalWireStatusNotice("live"), null);
	assert.match(legalWireStatusNotice("reconnecting"), /failed/i);
	assert.match(legalWireStatusNotice("delayed"), /delayed/i);
});
