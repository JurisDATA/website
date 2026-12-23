import test from "node:test";
import assert from "node:assert/strict";
import {
	buildLegalWireFeedSections,
	formatLegalWireRelativeTime,
	formatLegalWireTimestamp,
	LEGAL_WIRE_FEED_PATH,
	NEWSLETTER_WALL_MAX_SCROLL_PX,
	NEWSLETTER_WALL_MIN_SCROLL_PX,
	newsletterWallScrollThreshold,
	normalizePreviewCount,
	shouldShowNewsletterWall,
	splitLegalWireItems,
} from "../src/lib/legal-wire/feed.ts";

function makeItems(count) {
	return Array.from({ length: count }, (_, index) => ({
		id: `item-${index + 1}`,
		title: `Headline ${index + 1}`,
		url: `https://example.org/headline-${index + 1}`,
		publishedAt: new Date(Date.UTC(2026, 11, 20, 18 - index, 0, 0)).toISOString(),
		source: "Example Wire",
	}));
}

function assertOrderedSections(sections, expectedKinds) {
	assert.deepEqual(
		sections.map((section) => section.kind),
		expectedKinds,
	);
	const kinds = sections.map((section) => section.kind);
	const previewIndex = kinds.indexOf("preview");
	const ctaIndex = kinds.indexOf("cta");
	const remainingIndex = kinds.indexOf("remaining");
	assert.equal(previewIndex, 0);
	assert.equal(ctaIndex, 1);
	assert.ok(previewIndex < ctaIndex);
	if (remainingIndex !== -1) {
		assert.ok(remainingIndex > ctaIndex);
	}
	assert.equal(kinds.filter((kind) => kind === "cta").length, 1);
}

test("N = 5 with a larger list: preview 5, CTA, then remaining updates", () => {
	const items = makeItems(8);
	const sections = buildLegalWireFeedSections(items, 5);
	assertOrderedSections(sections, ["preview", "cta", "remaining"]);
	assert.deepEqual(
		sections[0].items.map((item) => item.id),
		["item-1", "item-2", "item-3", "item-4", "item-5"],
	);
	assert.deepEqual(
		sections[2].items.map((item) => item.id),
		["item-6", "item-7", "item-8"],
	);
	const split = splitLegalWireItems(items, 5);
	assert.equal(split.preview.length, 5);
	assert.equal(split.remaining.length, 3);
});

test("N = 5 with a smaller list: all items in preview, CTA after preview, no remaining section", () => {
	const sections = buildLegalWireFeedSections(makeItems(3), 5);
	assertOrderedSections(sections, ["preview", "cta"]);
	assert.equal(sections[0].items.length, 3);
	assert.equal(splitLegalWireItems(makeItems(3), 5).remaining.length, 0);
});

test("N = 5 with exactly five items: preview 5, CTA, no remaining section", () => {
	const sections = buildLegalWireFeedSections(makeItems(5), 5);
	assertOrderedSections(sections, ["preview", "cta"]);
	assert.equal(sections[0].items.length, 5);
	assert.equal(splitLegalWireItems(makeItems(5), 5).remaining.length, 0);
});

test("empty list still keeps the CTA section after the empty preview", () => {
	const sections = buildLegalWireFeedSections([], 5);
	assertOrderedSections(sections, ["preview", "cta"]);
	assert.deepEqual(sections[0].items, []);
});

test("smaller and larger preview counts split correctly", () => {
	const items = makeItems(4);
	const two = buildLegalWireFeedSections(items, 2);
	assertOrderedSections(two, ["preview", "cta", "remaining"]);
	assert.deepEqual(
		two[0].items.map((item) => item.id),
		["item-1", "item-2"],
	);
	assert.deepEqual(
		two[2].items.map((item) => item.id),
		["item-3", "item-4"],
	);

	const ten = buildLegalWireFeedSections(makeItems(12), 10);
	assertOrderedSections(ten, ["preview", "cta", "remaining"]);
	assert.equal(ten[0].items.length, 10);
	assert.equal(ten[2].items.length, 2);
});

test("preview count falls back to 5 when invalid", () => {
	assert.equal(normalizePreviewCount(0), 5);
	assert.equal(normalizePreviewCount(-2), 5);
	assert.equal(normalizePreviewCount(2.5), 5);
	const sections = buildLegalWireFeedSections(makeItems(7), 0);
	assert.equal(sections[0].items.length, 5);
	assert.equal(sections[2].items.length, 2);
});

test("timestamps format deterministically in UTC", () => {
	assert.equal(
		formatLegalWireTimestamp("2026-12-20T17:45:00.000Z"),
		"Sun, Dec 20, 2026 · 17:45 UTC",
	);
	assert.equal(
		formatLegalWireTimestamp("2026-12-19T00:00:00.000Z"),
		"Sat, Dec 19, 2026",
	);
	assert.equal(formatLegalWireTimestamp(null), "");
	assert.equal(formatLegalWireTimestamp("bad"), "");
});

test("relative feed time is derived from the item timestamp", () => {
	const now = Date.parse("2026-12-20T18:00:00.000Z");
	const ago = (ms) => new Date(now - ms).toISOString();
	assert.equal(formatLegalWireRelativeTime(ago(0), now), "JUST NOW");
	assert.equal(formatLegalWireRelativeTime(ago(30_000), now), "JUST NOW");
	assert.equal(formatLegalWireRelativeTime(ago(60_000), now), "1 MIN AGO");
	assert.equal(formatLegalWireRelativeTime(ago(12 * 60_000), now), "12 MIN AGO");
	assert.equal(formatLegalWireRelativeTime(ago(60 * 60_000), now), "1 HR AGO");
	assert.equal(formatLegalWireRelativeTime(ago(2 * 60 * 60_000), now), "2 HR AGO");
	assert.equal(formatLegalWireRelativeTime(ago(24 * 60 * 60_000), now), "1 DAY AGO");
	assert.equal(formatLegalWireRelativeTime(ago(3 * 24 * 60 * 60_000), now), "3 DAYS AGO");
	const oldIso = ago(45 * 24 * 60 * 60_000);
	assert.equal(formatLegalWireRelativeTime(oldIso, now), formatLegalWireTimestamp(oldIso));
	// Future timestamps clamp to JUST NOW instead of showing negative ages.
	assert.equal(formatLegalWireRelativeTime(new Date(now + 60_000).toISOString(), now), "JUST NOW");
	assert.equal(formatLegalWireRelativeTime(null, now), "");
	assert.equal(formatLegalWireRelativeTime("bad", now), "");
	assert.equal(formatLegalWireRelativeTime(ago(0), Number.NaN), "");
});

test("ticker links target the Legal Wire feed path", () => {
	assert.equal(LEGAL_WIRE_FEED_PATH, "/legal-wire");
});

test("newsletter wall scroll threshold is bounded and respects dismissal", () => {
	assert.equal(newsletterWallScrollThreshold(800), 360);
	assert.equal(newsletterWallScrollThreshold(400), NEWSLETTER_WALL_MIN_SCROLL_PX);
	assert.equal(newsletterWallScrollThreshold(2000), NEWSLETTER_WALL_MAX_SCROLL_PX);
	assert.equal(newsletterWallScrollThreshold(Number.NaN), NEWSLETTER_WALL_MIN_SCROLL_PX);
	assert.equal(newsletterWallScrollThreshold(-10), NEWSLETTER_WALL_MIN_SCROLL_PX);

	assert.equal(
		shouldShowNewsletterWall({ scrollY: 0, viewportHeight: 800, dismissed: false }),
		false,
	);
	assert.equal(
		shouldShowNewsletterWall({ scrollY: 359, viewportHeight: 800, dismissed: false }),
		false,
	);
	assert.equal(
		shouldShowNewsletterWall({ scrollY: 360, viewportHeight: 800, dismissed: false }),
		true,
	);
	assert.equal(
		shouldShowNewsletterWall({ scrollY: 360, viewportHeight: 800, dismissed: true }),
		false,
	);
	assert.equal(
		shouldShowNewsletterWall({ scrollY: 279, viewportHeight: 400, dismissed: false }),
		false,
	);
	assert.equal(
		shouldShowNewsletterWall({ scrollY: 280, viewportHeight: 400, dismissed: false }),
		true,
	);
	assert.equal(
		shouldShowNewsletterWall({ scrollY: -50, viewportHeight: 400, dismissed: false }),
		false,
	);
});
