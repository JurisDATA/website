/**
 * Pure Legal Wire status/freshness derivation.
 * Precedence: Offline > Delayed > Reconnecting > Live. Stale data is never Live.
 */
import type { LegalWirePublicSnapshot, LegalWireSourceKind, LegalWireStatus } from "./types.ts";

export const LEGAL_WIRE_STATUS_LABELS: Record<LegalWireStatus, string> = {
	live: "Live",
	reconnecting: "Reconnecting",
	delayed: "Delayed",
	offline: "Offline",
};

export const LEGAL_WIRE_STATUS_DESCRIPTIONS: Record<LegalWireStatus, string> = {
	live: "Receiving fresh updates.",
	reconnecting: "Showing cached headlines; the latest refresh failed.",
	delayed: "Showing cached headlines that are older than the freshness threshold.",
	offline: "No successful snapshot is cached yet.",
};

export function legalWireStatusLabel(status: LegalWireStatus): string {
	return LEGAL_WIRE_STATUS_LABELS[status] ?? LEGAL_WIRE_STATUS_LABELS.offline;
}

/**
 * Feed panel title. Daily Brief data is not real-time, so the "Live" word is
 * only shown when the derived status actually says live.
 */
export function legalWireFeedTitle(status: LegalWireStatus): string {
	return status === "live" ? "Live Intel Feed" : "Intel Feed";
}

export function legalWireStatusDescription(status: LegalWireStatus): string {
	return LEGAL_WIRE_STATUS_DESCRIPTIONS[status] ?? LEGAL_WIRE_STATUS_DESCRIPTIONS.offline;
}

export function deriveLegalWireStatus(
	snapshot: Pick<LegalWirePublicSnapshot, "lastSuccessfulAt" | "lastAttemptFailed">,
	nowMs: number,
	freshnessThresholdMs: number,
): LegalWireStatus {
	if (!snapshot.lastSuccessfulAt) return "offline";
	const lastSuccessMs = Date.parse(snapshot.lastSuccessfulAt);
	if (!Number.isFinite(lastSuccessMs)) return "offline";

	const ageMs = nowMs - lastSuccessMs;
	if (ageMs > freshnessThresholdMs) return "delayed";
	if (snapshot.lastAttemptFailed) return "reconnecting";
	return "live";
}

/** Empty-state copy for the feed. Daily Brief is default-deny until items are approved public. */
export function legalWireEmptyCopy(
	status: LegalWireStatus,
	source: LegalWireSourceKind,
): { title: string; description: string } {
	if (source === "daily-brief") {
		if (status === "reconnecting") {
			return {
				title: "Reconnecting to Legal Wire",
				description: "The latest Daily Brief refresh failed and no public items are cached.",
			};
		}
		if (status === "delayed") {
			return {
				title: "No public Legal Wire updates yet",
				description: "The latest Daily Brief snapshot has no items approved for public display.",
			};
		}
		return {
			title: "No public Legal Wire updates yet",
			description:
				"Daily Brief items appear here only after they are explicitly approved as public.",
		};
	}

	if (status === "offline") {
		return {
			title: "Legal Wire is offline",
			description:
				"No scanner snapshot is cached yet. The scanner is unreachable or has not responded.",
		};
	}
	if (status === "delayed") {
		return {
			title: "No Legal Wire updates yet",
			description: "The cached snapshot is stale and does not contain any items.",
		};
	}
	if (status === "reconnecting") {
		return {
			title: "Reconnecting to Legal Wire",
			description: "The latest refresh failed and no cached items are available.",
		};
	}
	return {
		title: "No Legal Wire updates yet",
		description: "The scanner is connected, but it has not published any items yet.",
	};
}

/** Short, honest copy for the single-line ticker strip. */
export function legalWireTickerEmptyMessage(
	status: LegalWireStatus,
	source: LegalWireSourceKind,
): string {
	if (source === "daily-brief") {
		if (status === "reconnecting") return "Reconnecting — no cached public Daily Brief items.";
		if (status === "delayed") return "Delayed — no approved public Daily Brief items yet.";
		return "No approved public Daily Brief items yet.";
	}
	if (status === "offline") return "Offline — scanner unavailable and no snapshot is cached yet.";
	if (status === "delayed") return "Delayed — no cached headlines are available.";
	if (status === "reconnecting") return "Reconnecting — no cached headlines are available.";
	return "No headlines yet.";
}

/** Honest notice shown on the feed when cached items are displayed. */
export function legalWireStatusNotice(
	status: LegalWireStatus,
	source: LegalWireSourceKind = "scanner",
): string | null {
	if (status === "reconnecting") {
		return "Latest refresh failed — showing cached updates.";
	}
	if (status === "delayed") {
		return source === "daily-brief"
			? "Daily Brief is not real-time — showing the latest approved public snapshot."
			: "Updates are delayed — showing the latest cached snapshot.";
	}
	if (status === "offline") {
		return "Offline — no successful refresh is cached.";
	}
	return null;
}
