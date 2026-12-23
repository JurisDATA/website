/**
 * Persistent per-item Legal Wire selection flags toggled from the private
 * Daily Brief page checkboxes.
 *
 * Default behavior lives in the Daily Brief JSON/source: every item is
 * included in the Legal Wire bar/feed unless explicitly opted out. This store
 * only records checkbox overrides (`true`/`false` per item id) in a small JSON
 * file under the persistent data directory (`<cwd>/data/legal-wire-flags.json`),
 * which is mounted as the data volume in production. No database or CMS
 * schema changes are required.
 *
 * Server-only: never import from browser code.
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export type DailyBriefDayFlags = Record<string, boolean>;
export type DailyBriefFlagsDocument = Record<string, DailyBriefDayFlags>;

export interface DailyBriefFlagStore {
	getFlags(date: string): Promise<DailyBriefDayFlags>;
	setFlag(date: string, itemId: string, enabled: boolean): Promise<void>;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeFlagsDocument(value: unknown): DailyBriefFlagsDocument {
	if (!isRecord(value)) return {};
	const result: DailyBriefFlagsDocument = {};
	for (const [date, day] of Object.entries(value)) {
		if (!DATE_RE.test(date) || !isRecord(day)) continue;
		const flags: DailyBriefDayFlags = {};
		for (const [itemId, enabled] of Object.entries(day)) {
			if (typeof enabled === "boolean") flags[itemId] = enabled;
		}
		if (Object.keys(flags).length > 0) result[date] = flags;
	}
	return result;
}

export function createDailyBriefFlagStore(filePath: string): DailyBriefFlagStore {
	if (!filePath) throw new TypeError("Daily Brief flag store path is required");
	let writeQueue: Promise<void> = Promise.resolve();

	async function readDocument(): Promise<DailyBriefFlagsDocument> {
		try {
			const text = await readFile(filePath, "utf8");
			return sanitizeFlagsDocument(JSON.parse(text));
		} catch {
			// Missing or unreadable/corrupt flag file falls back to defaults.
			return {};
		}
	}

	async function writeDocument(document: DailyBriefFlagsDocument): Promise<void> {
		await mkdir(dirname(filePath), { recursive: true });
		const temporaryPath = `${filePath}.${globalThis.process?.pid ?? "write"}.tmp`;
		await writeFile(temporaryPath, `${JSON.stringify(document, null, 2)}\n`, "utf8");
		await rename(temporaryPath, filePath);
	}

	return {
		async getFlags(date) {
			if (!DATE_RE.test(date)) return {};
			await writeQueue.catch(() => {});
			const document = await readDocument();
			return { ...(document[date] ?? {}) };
		},
		async setFlag(date, itemId, enabled) {
			if (!DATE_RE.test(date)) {
				throw new TypeError("Daily Brief flag date must be YYYY-MM-DD");
			}
			if (!itemId.startsWith(`${date}:`) || itemId.length > 512) {
				throw new TypeError("Daily Brief flag item id is invalid");
			}
			const run = async () => {
				const document = await readDocument();
				const day = { ...(document[date] ?? {}), [itemId]: Boolean(enabled) };
				document[date] = day;
				await writeDocument(document);
			};
			writeQueue = writeQueue.catch(() => {}).then(run);
			return writeQueue;
		},
	};
}

export function defaultDailyBriefFlagsPath(): string {
	const cwd = (globalThis as { process?: { cwd?: () => string } }).process?.cwd?.() ?? ".";
	return join(cwd, "data", "legal-wire-flags.json");
}

let defaultStore: DailyBriefFlagStore | null = null;

export function getDailyBriefFlagStore(): DailyBriefFlagStore {
	if (!defaultStore) {
		defaultStore = createDailyBriefFlagStore(defaultDailyBriefFlagsPath());
	}
	return defaultStore;
}
