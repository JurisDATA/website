/**
 * Browser-side Legal Wire polling and DOM updates.
 *
 * Polls only our same-origin /api/legal-wire endpoint on the configured
 * interval. Never receives or calls the external scanner directly.
 */
import {
	formatLegalWireRelativeTime,
	formatLegalWireTimestamp,
	LEGAL_WIRE_FEED_PATH,
	shouldShowNewsletterWall,
	splitLegalWireItems,
} from "./feed.ts";
import {
	deriveLegalWireStatus,
	legalWireEmptyCopy,
	legalWireFeedTitle,
	legalWireStatusDescription,
	legalWireStatusLabel,
	legalWireStatusNotice,
	legalWireTickerEmptyMessage,
} from "./status.ts";
import type {
	LegalWireItem,
	LegalWirePublicSnapshot,
	LegalWireSourceKind,
	LegalWireStatus,
} from "./types.ts";

const API_ENDPOINT = "/api/legal-wire";
const CLIENT_FETCH_TIMEOUT_MS = 10000;
const MIN_INTERVAL_MS = 15000;
const DEFAULT_INTERVAL_MS = 60000;
const DEFAULT_FRESHNESS_MS = 180000;
const DEFAULT_PREVIEW_COUNT = 5;

type PollResult =
	| { ok: true; snapshot: LegalWirePublicSnapshot }
	| { ok: false };

type PollListener = (result: PollResult) => void;

interface Poller {
	listeners: Set<PollListener>;
	timer: ReturnType<typeof setInterval> | null;
	polling: boolean;
}

const pollers = new Map<number, Poller>();

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeHttpUrl(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	if (!trimmed) return null;
	try {
		const url = new URL(trimmed);
		if (url.protocol !== "http:" && url.protocol !== "https:") return null;
		if (url.username || url.password) return null;
		return url.href;
	} catch {
		return null;
	}
}

function parsePublicSnapshot(value: unknown): LegalWirePublicSnapshot | null {
	if (!isRecord(value)) return null;
	if (!Array.isArray(value.items)) return null;
	if (value.lastSuccessfulAt !== null && typeof value.lastSuccessfulAt !== "string") return null;
	if (typeof value.lastAttemptFailed !== "boolean") return null;

	let lastSuccessfulAt: string | null = null;
	if (typeof value.lastSuccessfulAt === "string" && Number.isFinite(Date.parse(value.lastSuccessfulAt))) {
		lastSuccessfulAt = value.lastSuccessfulAt;
	}

	const items: LegalWireItem[] = [];
	for (const raw of value.items) {
		if (!isRecord(raw)) continue;
		const id = typeof raw.id === "string" ? raw.id.trim() : "";
		const title = typeof raw.title === "string" ? raw.title.trim() : "";
		const url = safeHttpUrl(raw.url);
		const publishedAt = typeof raw.publishedAt === "string" ? raw.publishedAt.trim() : "";
		const source = typeof raw.source === "string" ? raw.source.trim() : "";
		if (!id || !title || !url || !publishedAt || !source) continue;
		if (!Number.isFinite(Date.parse(publishedAt))) continue;
		const item: LegalWireItem = { id, title, url, publishedAt, source };
		if (typeof raw.summary === "string" && raw.summary.trim()) {
			item.summary = raw.summary.trim();
		}
		items.push(item);
	}

	return { items, lastSuccessfulAt, lastAttemptFailed: value.lastAttemptFailed };
}

function offlineSnapshot(): LegalWirePublicSnapshot {
	return { items: [], lastSuccessfulAt: null, lastAttemptFailed: true };
}

function parseSnapshotAttribute(value: string | undefined): LegalWirePublicSnapshot {
	if (!value) return offlineSnapshot();
	try {
		return parsePublicSnapshot(JSON.parse(value)) ?? offlineSnapshot();
	} catch {
		return offlineSnapshot();
	}
}

function readSource(value: string | undefined): LegalWireSourceKind {
	return value === "scanner" ? "scanner" : "daily-brief";
}

function readPositiveInt(value: string | undefined, fallback: number): number {
	if (!value) return fallback;
	const parsed = Number(value);
	return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function readInterval(value: string | undefined): number {
	return Math.max(MIN_INTERVAL_MS, readPositiveInt(value, DEFAULT_INTERVAL_MS));
}

function readFreshness(value: string | undefined): number {
	return readPositiveInt(value, DEFAULT_FRESHNESS_MS);
}

function readPreviewCount(value: string | undefined): number {
	return readPositiveInt(value, DEFAULT_PREVIEW_COUNT);
}

async function fetchLegalWireSnapshot(): Promise<PollResult> {
	const controller = new AbortController();
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<never>((_, reject) => {
		timer = setTimeout(() => {
			controller.abort();
			reject(new Error("legal_wire_client_timeout"));
		}, CLIENT_FETCH_TIMEOUT_MS);
	});
	try {
		const request = (async () => {
			const response = await fetch(API_ENDPOINT, {
				method: "GET",
				headers: { Accept: "application/json" },
				cache: "no-store",
				credentials: "same-origin",
				signal: controller.signal,
			});
			if (!response.ok) throw new Error("legal_wire_client_http_error");
			const data = await response.json();
			const snapshot = parsePublicSnapshot(data);
			if (!snapshot) throw new Error("legal_wire_client_bad_payload");
			return snapshot;
		})();
		const snapshot = await Promise.race([request, timeout]);
		return { ok: true, snapshot };
	} catch {
		return { ok: false };
	} finally {
		if (timer !== undefined) clearTimeout(timer);
	}
}

/** One shared poller per interval so ticker + feed do not double-poll. */
function subscribeToLegalWire(intervalMs: number, listener: PollListener): () => void {
	let poller = pollers.get(intervalMs);
	if (!poller) {
		poller = { listeners: new Set(), timer: null, polling: false };
		pollers.set(intervalMs, poller);
		const activePoller = poller;
		activePoller.timer = setInterval(async () => {
			if (activePoller.polling) return;
			activePoller.polling = true;
			const result = await fetchLegalWireSnapshot();
			activePoller.polling = false;
			for (const current of Array.from(activePoller.listeners)) {
				try {
					current(result);
				} catch {
					// Keep polling for other listeners if one DOM update fails.
				}
			}
		}, intervalMs);
	}
	poller.listeners.add(listener);

	return () => {
		const activePoller = pollers.get(intervalMs);
		if (!activePoller) return;
		activePoller.listeners.delete(listener);
		if (activePoller.listeners.size === 0) {
			if (activePoller.timer !== null) clearInterval(activePoller.timer);
			pollers.delete(intervalMs);
		}
	};
}

function createTickerLink(item: LegalWireItem, nonFocusable: boolean): HTMLAnchorElement | null {
	if (!safeHttpUrl(item.url)) return null;
	const link = document.createElement("a");
	link.className = "jd-lw-ticker-link";
	// Ticker headlines open the public Legal Wire feed, not the external source.
	link.href = LEGAL_WIRE_FEED_PATH;
	link.textContent = item.title;
	link.title = item.source ? `${item.title} — ${item.source}` : item.title;
	if (nonFocusable) link.tabIndex = -1;
	return link;
}

function buildTickerCopy(
	items: LegalWireItem[],
	duplicate: boolean,
	source: LegalWireSourceKind,
): DocumentFragment {
	const fragment = document.createDocumentFragment();
	let rendered = 0;
	for (const item of items) {
		const link = createTickerLink(item, duplicate);
		if (!link) continue;
		fragment.append(link);
		const separator = document.createElement("span");
		separator.className = "jd-lw-ticker-sep";
		separator.setAttribute("aria-hidden", "true");
		separator.textContent = "///";
		fragment.append(separator);
		rendered += 1;
	}
	if (rendered === 0 && !duplicate) {
		const empty = document.createElement("span");
		empty.className = "jd-lw-ticker-empty";
		empty.textContent = legalWireTickerEmptyMessage("offline", source);
		fragment.append(empty);
	}
	return fragment;
}

function renderTickerItems(
	root: HTMLElement,
	items: LegalWireItem[],
	status: LegalWireStatus,
	source: LegalWireSourceKind,
	previewCount: number,
): void {
	const primary = root.querySelector<HTMLElement>("[data-lw-copy-primary]");
	const duplicate = root.querySelector<HTMLElement>("[data-lw-copy-dup]");
	if (!primary || !duplicate) return;
	const visibleItems = items.slice(0, previewCount);
	if (visibleItems.length === 0) {
		primary.replaceChildren();
		const empty = document.createElement("span");
		empty.className = "jd-lw-ticker-empty";
		empty.textContent = legalWireTickerEmptyMessage(status, source);
		primary.append(empty);
		duplicate.replaceChildren();
		scheduleTickerScrollUpdate(root);
		return;
	}
	const primaryFragment = buildTickerCopy(visibleItems, false, source);
	const duplicateFragment = buildTickerCopy(visibleItems, true, source);
	primary.replaceChildren(primaryFragment);
	duplicate.replaceChildren(duplicateFragment);
	scheduleTickerScrollUpdate(root);
}

function applyTickerStatus(root: HTMLElement, status: LegalWireStatus): void {
	const badge = root.querySelector<HTMLElement>("[data-lw-status]");
	if (!badge) return;
	badge.dataset.status = status;
	badge.title = legalWireStatusDescription(status);
	const label = badge.querySelector<HTMLElement>("[data-lw-status-label]");
	if (label) label.textContent = legalWireStatusLabel(status);
}

function updateTickerScroll(root: HTMLElement): void {
	const viewport = root.querySelector<HTMLElement>(".jd-lw-ticker-viewport");
	const primary = root.querySelector<HTMLElement>("[data-lw-copy-primary]");
	if (!viewport || !primary) return;
	const scrollable = primary.scrollWidth > viewport.clientWidth + 1;
	root.dataset.scroll = scrollable ? "true" : "false";
}

const tickerScrollFrames = new WeakMap<HTMLElement, number>();

function scheduleTickerScrollUpdate(root: HTMLElement): void {
	const previous = tickerScrollFrames.get(root);
	if (previous !== undefined) cancelAnimationFrame(previous);
	const frame = requestAnimationFrame(() => {
		tickerScrollFrames.delete(root);
		updateTickerScroll(root);
	});
	tickerScrollFrames.set(root, frame);
}

function setPauseState(root: HTMLElement, button: HTMLButtonElement, paused: boolean): void {
	root.dataset.paused = paused ? "true" : "false";
	button.setAttribute("aria-pressed", paused ? "true" : "false");
	const label = paused ? "Resume ticker" : "Pause ticker";
	button.setAttribute("aria-label", label);
	button.title = label;
}

function buildAnnouncement(
	statusChanged: boolean,
	status: LegalWireStatus,
	addedItems: LegalWireItem[],
): string {
	const parts: string[] = [];
	if (statusChanged) {
		parts.push(`Legal Wire status: ${legalWireStatusLabel(status)}.`);
	}
	if (addedItems.length === 1) {
		parts.push(`New Legal Wire item: ${addedItems[0].title}`);
	} else if (addedItems.length > 1) {
		const shown = addedItems.slice(0, 3).map((item) => item.title).join("; ");
		const extra = addedItems.length > 3 ? "; and more" : "";
		parts.push(`${addedItems.length} new Legal Wire items: ${shown}${extra}`);
	}
	return parts.join(" ");
}

function initTicker(root: HTMLElement): void {
	const initial = parseSnapshotAttribute(root.dataset.initialSnapshot);
	const intervalMs = readInterval(root.dataset.refreshIntervalMs);
	const freshnessMs = readFreshness(root.dataset.freshnessThresholdMs);
	const previewCount = readPreviewCount(root.dataset.previewCount);
	const source = readSource(root.dataset.source);

	let state: LegalWirePublicSnapshot = initial;
	let status = deriveLegalWireStatus(state, Date.now(), freshnessMs);
	let itemsSignature = JSON.stringify(state.items);
	let lastStatus: LegalWireStatus | null = status;
	const knownIds = new Set(state.items.map((item) => item.id));

	const announcer = root.querySelector<HTMLElement>("[data-lw-announcer]");
	const pauseButton = root.querySelector<HTMLButtonElement>("[data-lw-pause]");
	if (pauseButton) {
		setPauseState(root, pauseButton, root.dataset.paused === "true");
		pauseButton.addEventListener("click", () => {
			const nextPaused = root.dataset.paused !== "true";
			setPauseState(root, pauseButton, nextPaused);
		});
	}

	applyTickerStatus(root, status);
	scheduleTickerScrollUpdate(root);

	const shell = root.closest<HTMLElement>(".jd-shell");
	const updateTickerHeight = (): void => {
		if (root.dataset.position !== "bottom" || !shell) return;
		const height = Math.ceil(root.getBoundingClientRect().height);
		if (height > 0) shell.style.setProperty("--jd-lw-ticker-height", `${height}px`);
	};
	updateTickerHeight();

	const viewport = root.querySelector<HTMLElement>(".jd-lw-ticker-viewport");
	if (viewport && typeof ResizeObserver !== "undefined") {
		const observer = new ResizeObserver(() => {
			scheduleTickerScrollUpdate(root);
			updateTickerHeight();
		});
		observer.observe(viewport);
		observer.observe(root);
	} else {
		window.addEventListener(
			"resize",
			() => {
				scheduleTickerScrollUpdate(root);
				updateTickerHeight();
			},
			{ passive: true },
		);
	}

	subscribeToLegalWire(intervalMs, (result) => {
		const nextState: LegalWirePublicSnapshot = result.ok
			? result.snapshot
			: { ...state, lastAttemptFailed: true };
		const nextStatus = deriveLegalWireStatus(nextState, Date.now(), freshnessMs);
		const nextSignature = JSON.stringify(nextState.items);
		const itemsChanged = nextSignature !== itemsSignature;
		const addedItems = result.ok
			? nextState.items.filter((item) => !knownIds.has(item.id))
			: [];
		if (result.ok) {
			for (const item of nextState.items) knownIds.add(item.id);
		}

		const statusChanged = lastStatus !== null && nextStatus !== lastStatus;
		state = nextState;
		status = nextStatus;
		itemsSignature = nextSignature;

		if (itemsChanged || (nextState.items.length === 0 && statusChanged)) {
			renderTickerItems(root, nextState.items, nextStatus, source, previewCount);
		}
		applyTickerStatus(root, nextStatus);
		if (announcer && (statusChanged || addedItems.length > 0)) {
			announcer.textContent = buildAnnouncement(statusChanged, nextStatus, addedItems);
		}
		lastStatus = nextStatus;
	});
}

function createFeedItem(
	item: LegalWireItem,
	options: { index: number; isNew: boolean; nowMs: number },
): HTMLLIElement | null {
	const href = safeHttpUrl(item.url);
	if (!href) return null;

	const li = document.createElement("li");
	li.className = "jd-lw-feed-item";
	if (options.isNew) li.classList.add("jd-lw-feed-item--new");
	li.dataset.lwFeedItem = "";
	li.style.setProperty("--jd-lw-index", String(options.index));

	const dot = document.createElement("span");
	dot.className = "jd-lw-feed-dot";
	dot.setAttribute("aria-hidden", "true");

	const card = document.createElement("article");
	card.className = "jd-lw-feed-card";

	const meta = document.createElement("p");
	meta.className = "jd-lw-feed-meta";
	const time = document.createElement("time");
	time.className = "jd-lw-feed-time";
	time.dateTime = item.publishedAt;
	time.title = formatLegalWireTimestamp(item.publishedAt);
	time.dataset.lwRelative = "";
	time.textContent = formatLegalWireRelativeTime(item.publishedAt, options.nowMs);
	const separator = document.createElement("span");
	separator.className = "jd-lw-feed-meta-sep";
	separator.setAttribute("aria-hidden", "true");
	separator.textContent = "•";
	const source = document.createElement("span");
	source.className = "jd-lw-feed-source";
	source.textContent = item.source;
	meta.append(time, separator, source);

	const heading = document.createElement("h4");
	heading.className = "jd-lw-feed-title";
	const link = document.createElement("a");
	link.href = href;
	link.target = "_blank";
	link.rel = "noopener noreferrer";
	link.textContent = item.title;
	const newTab = document.createElement("span");
	newTab.className = "jd-sr-only";
	newTab.textContent = " (opens in new tab)";
	link.append(newTab);
	heading.append(link);

	card.append(meta, heading);
	if (item.summary) {
		const summary = document.createElement("p");
		summary.className = "jd-lw-feed-summary";
		summary.textContent = item.summary;
		card.append(summary);
	}
	li.append(dot, card);
	return li;
}

function renderFeedLists(
	root: HTMLElement,
	items: LegalWireItem[],
	status: LegalWireStatus,
	previewCount: number,
	source: LegalWireSourceKind,
	newIds: ReadonlySet<string> = new Set(),
): void {
	const previewList = root.querySelector<HTMLElement>("[data-lw-feed-preview]");
	const remainingWrap = root.querySelector<HTMLElement>("[data-lw-feed-more-wrap]");
	const remainingList = root.querySelector<HTMLElement>("[data-lw-feed-remaining]");
	const empty = root.querySelector<HTMLElement>("[data-lw-feed-empty]");
	if (!previewList || !remainingWrap || !remainingList || !empty) return;

	if (items.length === 0) {
		previewList.hidden = true;
		previewList.replaceChildren();
		remainingWrap.hidden = true;
		remainingList.replaceChildren();
		const copy = legalWireEmptyCopy(status, source);
		const title = empty.querySelector<HTMLElement>("[data-lw-feed-empty-title]");
		const description = empty.querySelector<HTMLElement>("[data-lw-feed-empty-desc]");
		if (title) title.textContent = copy.title;
		if (description) description.textContent = copy.description;
		empty.hidden = false;
		return;
	}

	empty.hidden = true;
	const nowMs = Date.now();
	const { preview, remaining } = splitLegalWireItems(items, previewCount);
	const previewNodes = preview
		.map((item, index) =>
			createFeedItem(item, { index, isNew: newIds.has(item.id), nowMs }),
		)
		.filter((node): node is HTMLLIElement => node !== null);
	const remainingNodes = remaining
		.map((item, index) =>
			createFeedItem(item, { index, isNew: newIds.has(item.id), nowMs }),
		)
		.filter((node): node is HTMLLIElement => node !== null);
	previewList.replaceChildren(...previewNodes);
	previewList.hidden = previewNodes.length === 0;
	remainingList.replaceChildren(...remainingNodes);
	remainingWrap.hidden = remainingNodes.length === 0;
}

function refreshRelativeTimes(root: HTMLElement, nowMs: number): void {
	root.querySelectorAll<HTMLTimeElement>("time[data-lw-relative]").forEach((time) => {
		const next = formatLegalWireRelativeTime(time.dateTime, nowMs);
		if (next) time.textContent = next;
	});
}

function applyFeedStatus(
	root: HTMLElement,
	state: LegalWirePublicSnapshot,
	status: LegalWireStatus,
	source: LegalWireSourceKind,
): void {
	root.dataset.status = status;
	const feedTitle = root.querySelector<HTMLElement>("[data-lw-feed-title]");
	if (feedTitle) feedTitle.textContent = legalWireFeedTitle(status);
	const badge = root.querySelector<HTMLElement>("[data-lw-feed-status]");
	if (badge) {
		badge.dataset.status = status;
		badge.title = legalWireStatusDescription(status);
		const label = badge.querySelector<HTMLElement>("[data-lw-feed-status-label]");
		if (label) label.textContent = legalWireStatusLabel(status);
	}
	const notice = root.querySelector<HTMLElement>("[data-lw-feed-notice]");
	if (notice) {
		const text = legalWireStatusNotice(status, source);
		notice.textContent = text ?? "";
		notice.hidden = !text || state.items.length === 0;
	}
	const updated = root.querySelector<HTMLElement>("[data-lw-feed-updated]");
	if (updated) {
		updated.textContent = state.lastSuccessfulAt
			? `Last successful update: ${formatLegalWireTimestamp(state.lastSuccessfulAt)}`
			: "No successful update yet.";
	}
	const empty = root.querySelector<HTMLElement>("[data-lw-feed-empty]");
	if (empty && state.items.length === 0) {
		const copy = legalWireEmptyCopy(status, source);
		const title = empty.querySelector<HTMLElement>("[data-lw-feed-empty-title]");
		const description = empty.querySelector<HTMLElement>("[data-lw-feed-empty-desc]");
		if (title) title.textContent = copy.title;
		if (description) description.textContent = copy.description;
	}
}

const WALL_DISMISSED_STORAGE_KEY = "jd:legal-wire-wall-dismissed";
const WALL_NOT_CONNECTED_MESSAGE =
	"Newsletter signup is not connected yet — no email was sent.";

function initNewsletterWall(root: HTMLElement): void {
	const dialog = root.querySelector<HTMLDialogElement>("[data-lw-wall]");
	if (!dialog) return;
	const wall: HTMLDialogElement = dialog;

	function wasDismissed(): boolean {
		try {
			return window.sessionStorage.getItem(WALL_DISMISSED_STORAGE_KEY) === "1";
		} catch {
			return false;
		}
	}

	function rememberDismissed(): void {
		try {
			window.sessionStorage.setItem(WALL_DISMISSED_STORAGE_KEY, "1");
		} catch {
			// Storage can be unavailable in private mode; the wall still works.
		}
	}

	let opened = false;

	function closeWall(): void {
		if (wall.open) wall.close();
	}

	function openWall(): void {
		if (opened || wall.open || wasDismissed()) return;
		opened = true;
		try {
			if (typeof wall.showModal === "function") {
				wall.showModal();
			} else {
				wall.setAttribute("open", "");
			}
		} catch {
			wall.setAttribute("open", "");
		}
		document.documentElement.classList.add("jd-lw-wall-open");
	}

	dialog.querySelectorAll<HTMLElement>("[data-lw-wall-close]").forEach((button) => {
		button.addEventListener("click", closeWall);
	});

	// Clicking the backdrop (the dialog element itself, outside the card) closes it.
	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) closeWall();
	});

	dialog.addEventListener("close", () => {
		document.documentElement.classList.remove("jd-lw-wall-open");
		rememberDismissed();
	});

	const form = dialog.querySelector<HTMLFormElement>("[data-lw-newsletter-form]");
	const status = dialog.querySelector<HTMLElement>("[data-lw-newsletter-status]");
	if (form) {
		form.addEventListener("submit", (event) => {
			event.preventDefault();
			if (!form.reportValidity()) return;
			if (status) {
				status.textContent = WALL_NOT_CONNECTED_MESSAGE;
				status.dataset.state = "unavailable";
			}
		});
	}

	if (wasDismissed()) return;

	let frame: number | null = null;
	const evaluate = (): void => {
		frame = null;
		if (opened || wasDismissed()) return;
		if (
			shouldShowNewsletterWall({
				scrollY: window.scrollY,
				viewportHeight: window.innerHeight,
				dismissed: false,
			})
		) {
			openWall();
		}
	};
	const schedule = (): void => {
		if (frame !== null) return;
		frame = requestAnimationFrame(evaluate);
	};

	window.addEventListener("scroll", schedule, { passive: true });
	window.addEventListener("resize", schedule, { passive: true });
}

function initFeed(root: HTMLElement): void {
	const initial = parseSnapshotAttribute(root.dataset.initialSnapshot);
	const intervalMs = readInterval(root.dataset.refreshIntervalMs);
	const freshnessMs = readFreshness(root.dataset.freshnessThresholdMs);
	const previewCount = readPreviewCount(root.dataset.previewCount);
	const source = readSource(root.dataset.source);

	let state: LegalWirePublicSnapshot = initial;
	let status = deriveLegalWireStatus(state, Date.now(), freshnessMs);
	let itemsSignature = JSON.stringify(state.items);
	const knownIds = new Set(state.items.map((item) => item.id));

	applyFeedStatus(root, state, status, source);
	refreshRelativeTimes(root, Date.now());
	initNewsletterWall(root);

	subscribeToLegalWire(intervalMs, (result) => {
		const nowMs = Date.now();
		const nextState: LegalWirePublicSnapshot = result.ok
			? result.snapshot
			: { ...state, lastAttemptFailed: true };
		const nextStatus = deriveLegalWireStatus(nextState, nowMs, freshnessMs);
		const nextSignature = JSON.stringify(nextState.items);
		const itemsChanged = nextSignature !== itemsSignature;
		const statusChanged = nextStatus !== status;
		const newIds = new Set<string>();
		if (result.ok) {
			for (const item of nextState.items) {
				if (!knownIds.has(item.id)) {
					newIds.add(item.id);
					knownIds.add(item.id);
				}
			}
		}

		state = nextState;
		status = nextStatus;
		itemsSignature = nextSignature;

		if (itemsChanged || (nextState.items.length === 0 && statusChanged)) {
			renderFeedLists(root, nextState.items, nextStatus, previewCount, source, newIds);
		} else {
			refreshRelativeTimes(root, nowMs);
		}
		applyFeedStatus(root, nextState, nextStatus, source);
	});
}

export function initLegalWireTickers(): void {
	document.querySelectorAll<HTMLElement>("[data-legal-wire-ticker]").forEach(initTicker);
}

export function initLegalWireFeeds(): void {
	document.querySelectorAll<HTMLElement>("[data-legal-wire-feed]").forEach(initFeed);
}
