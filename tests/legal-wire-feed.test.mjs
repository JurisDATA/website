import test from "node:test";
import assert from "node:assert/strict";
import {
	buildLegalWireFeedSections,
	formatLegalWireTimestamp,
	normalizePreviewCount,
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
