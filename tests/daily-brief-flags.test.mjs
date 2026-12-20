import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	DAILY_BRIEF_ALLOWED_USERS,
	dailyBriefHtmlResponse,
} from "../src/lib/daily-brief-access.ts";
import {
	getDailyBriefFlagsResponse,
	updateDailyBriefFlagResponse,
} from "../src/lib/daily-brief-flags-api.ts";
import {
	createDailyBriefFlagStore,
	defaultDailyBriefFlagsPath,
} from "../src/lib/daily-brief-flags.server.ts";

const ALLOWED_USER = { id: Object.keys(DAILY_BRIEF_ALLOWED_USERS)[0] };
const DENIED_USER = { id: "01NOTALLOWEDUSER0000000000" };
const DATE = "2026-12-19";
const ITEM_ID = "2026-12-19:reg:https://example.org/item-a";
const API_URL = new URL("https://jurisdata.me/api/daily-brief/flags");

async function tempFlagsPath() {
	const directory = await mkdtemp(join(tmpdir(), "jurisdata-flags-"));
	return {
		directory,
		filePath: join(directory, "nested", "legal-wire-flags.json"),
		cleanup: () => rm(directory, { recursive: true, force: true }),
	};
}

function jsonRequest(url, body, headers = {}) {
	return new Request(url, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Origin: "https://jurisdata.me",
			...headers,
		},
		body: typeof body === "string" ? body : JSON.stringify(body),
	});
}

test("flag store persists per-item overrides in a JSON data file and isolates dates", async () => {
	const temp = await tempFlagsPath();
	try {
		const store = createDailyBriefFlagStore(temp.filePath);
		assert.deepEqual(await store.getFlags(DATE), {});
		await store.setFlag(DATE, ITEM_ID, false);
		await store.setFlag("2026-12-20", "2026-12-20:cyber:https://example.org/b", true);
		assert.deepEqual(await store.getFlags(DATE), { [ITEM_ID]: false });
		assert.deepEqual(await store.getFlags("2026-12-20"), {
			"2026-12-20:cyber:https://example.org/b": true,
		});

		const raw = JSON.parse(await readFile(temp.filePath, "utf8"));
		assert.deepEqual(raw[DATE], { [ITEM_ID]: false });

		const reopened = createDailyBriefFlagStore(temp.filePath);
		assert.deepEqual(await reopened.getFlags(DATE), { [ITEM_ID]: false });
		await reopened.setFlag(DATE, ITEM_ID, true);
		assert.deepEqual(await store.getFlags(DATE), { [ITEM_ID]: true });
	} finally {
		await temp.cleanup();
	}
});

test("flag store validates ids, serializes concurrent writes, and handles corrupt files", async () => {
	const temp = await tempFlagsPath();
	try {
		const store = createDailyBriefFlagStore(temp.filePath);
		await assert.rejects(() => store.setFlag("not-a-date", ITEM_ID, false), /YYYY-MM-DD/);
		await assert.rejects(
			() => store.setFlag(DATE, "2026-12-20:reg:https://example.org/x", false),
			/item id/,
		);
		await assert.rejects(() => store.setFlag(DATE, `${DATE}:${"x".repeat(600)}`, false), /item id/);
		assert.deepEqual(await store.getFlags("bad-date"), {});

		const second = `${DATE}:reg:https://example.org/item-b`;
		await Promise.all([
			store.setFlag(DATE, ITEM_ID, false),
			store.setFlag(DATE, second, false),
		]);
		assert.deepEqual(await store.getFlags(DATE), { [ITEM_ID]: false, [second]: false });

		await writeFile(temp.filePath, "{corrupt", "utf8");
		assert.deepEqual(await store.getFlags(DATE), {});
		await store.setFlag(DATE, ITEM_ID, false);
		assert.deepEqual(await store.getFlags(DATE), { [ITEM_ID]: false });
	} finally {
		await temp.cleanup();
	}
});

test("default flags path lives under data/ in the persistent data directory", () => {
	assert.match(defaultDailyBriefFlagsPath(), /data[\\/]legal-wire-flags\.json$/);
});

test("flags API is private: anonymous and non-allowlisted users receive the same 404", async () => {
	const temp = await tempFlagsPath();
	try {
		const store = createDailyBriefFlagStore(temp.filePath);
		for (const user of [null, undefined, DENIED_USER]) {
			const getResponse = await getDailyBriefFlagsResponse({
				user,
				url: new URL(`${API_URL}?date=${DATE}`),
				store,
			});
			assert.equal(getResponse.status, 404);
			assert.equal(await getResponse.text(), "Not Found");
			const headers = getResponse.headers;
			assert.equal(headers.get("cache-control"), "private, no-store, max-age=0");
			assert.equal(headers.get("x-robots-tag"), "noindex, nofollow, noarchive");

			const postResponse = await updateDailyBriefFlagResponse({
				user,
				url: API_URL,
				request: jsonRequest(API_URL, { date: DATE, itemId: ITEM_ID, enabled: false }),
				store,
			});
			assert.equal(postResponse.status, 404);
			assert.equal(await postResponse.text(), "Not Found");
		}
	} finally {
		await temp.cleanup();
	}
});

test("flags API validates requests and persists allowlisted checkbox changes", async () => {
	const temp = await tempFlagsPath();
	try {
		const store = createDailyBriefFlagStore(temp.filePath);

		const missingDate = await getDailyBriefFlagsResponse({
			user: ALLOWED_USER,
			url: API_URL,
			store,
		});
		assert.equal(missingDate.status, 400);
		assert.deepEqual(await missingDate.json(), { error: "invalid_date" });

		const initial = await getDailyBriefFlagsResponse({
			user: ALLOWED_USER,
			url: new URL(`${API_URL}?date=${DATE}`),
			store,
		});
		assert.equal(initial.status, 200);
		assert.equal(initial.headers.get("cache-control"), "private, no-store, max-age=0");
		assert.deepEqual(await initial.json(), { date: DATE, flags: {} });

		const crossOrigin = await updateDailyBriefFlagResponse({
			user: ALLOWED_USER,
			url: API_URL,
			request: jsonRequest(
				API_URL,
				{ date: DATE, itemId: ITEM_ID, enabled: false },
				{ Origin: "https://evil.example" },
			),
			store,
		});
		assert.equal(crossOrigin.status, 403);

		const wrongType = await updateDailyBriefFlagResponse({
			user: ALLOWED_USER,
			url: API_URL,
			request: new Request(API_URL, {
				method: "POST",
				headers: { "Content-Type": "text/plain", Origin: "https://jurisdata.me" },
				body: JSON.stringify({ date: DATE, itemId: ITEM_ID, enabled: false }),
			}),
			store,
		});
		assert.equal(wrongType.status, 415);

		const invalidJson = await updateDailyBriefFlagResponse({
			user: ALLOWED_USER,
			url: API_URL,
			request: jsonRequest(API_URL, "{bad json"),
			store,
		});
		assert.equal(invalidJson.status, 400);

		for (const payload of [
			null,
			{},
			{ date: "bad", itemId: ITEM_ID, enabled: false },
			{ date: DATE, itemId: "2026-12-20:reg:https://example.org/x", enabled: false },
			{ date: DATE, itemId: ITEM_ID.slice(1), enabled: false },
			{ date: DATE, itemId: ITEM_ID, enabled: "false" },
		]) {
			const response = await updateDailyBriefFlagResponse({
				user: ALLOWED_USER,
				url: API_URL,
				request: jsonRequest(API_URL, payload),
				store,
			});
			assert.equal(response.status, 400);
		}

		const saved = await updateDailyBriefFlagResponse({
			user: ALLOWED_USER,
			url: API_URL,
			request: jsonRequest(API_URL, { date: DATE, itemId: ITEM_ID, enabled: false }),
			store,
		});
		assert.equal(saved.status, 200);
		assert.deepEqual(await saved.json(), { ok: true, date: DATE, itemId: ITEM_ID, enabled: false });

		const after = await getDailyBriefFlagsResponse({
			user: ALLOWED_USER,
			url: new URL(`${API_URL}?date=${DATE}`),
			store,
		});
		assert.deepEqual(await after.json(), { date: DATE, flags: { [ITEM_ID]: false } });

		await store.setFlag(DATE, ITEM_ID, true);
		const reenabled = await updateDailyBriefFlagResponse({
			user: ALLOWED_USER,
			url: API_URL,
			request: jsonRequest(API_URL, { date: DATE, itemId: ITEM_ID, enabled: true }),
			store,
		});
		assert.equal(reenabled.status, 200);
		assert.deepEqual(await store.getFlags(DATE), { [ITEM_ID]: true });
	} finally {
		await temp.cleanup();
	}
});

test("Daily Brief HTML CSP allows same-origin checkbox fetches only", () => {
	const response = dailyBriefHtmlResponse("<html>ok</html>");
	const csp = response.headers.get("content-security-policy") ?? "";
	assert.match(csp, /connect-src 'self'/);
	assert.match(csp, /script-src 'unsafe-inline'/);
	assert.equal(response.headers.get("cache-control"), "private, no-store, max-age=0");
});
