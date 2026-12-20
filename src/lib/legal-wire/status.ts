/**
 * Pure Legal Wire status/freshness derivation.
 * Precedence: Offline > Delayed > Reconnecting > Live. Stale data is never Live.
 */
import type { LegalWirePublicSnapshot, LegalWireStatus } from "./types.ts";

export const LEGAL_WIRE_STATUS_LABELS: Record<LegalWireStatus, string> = {
	live: "Live",
	reconnecting: "Reconnecting",
	delayed: "Delayed",
	offline: "Offline",
};

export const LEGAL_WIRE_STATUS_DESCRIPTIONS: Record<LegalWireStatus, string> = {
	live: "Receiving fresh scanner updates.",
	reconnecting: "Showing cached headlines; the latest refresh failed.",
	delayed: "Showing cached headlines that are older than the freshness threshold.",
	offline: "No successful scanner snapshot is cached yet.",
};

export function legalWireStatusLabel(status: LegalWireStatus): string {
	return LEGAL_WIRE_STATUS_LABELS[status] ?? LEGAL_WIRE_STATUS_LABELS.offline;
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

/** Small safe helper for UI copy when no items are available. */
export function legalWireEmptyCopy(
	status: LegalWireStatus,
	scannerConfigured: boolean,
): { title: string; description: string } {
	if (status === "offline") {
		return {
			title: "Legal Wire is offline",
			description: scannerConfigured
				? "No scanner snapshot is cached yet. The scanner is unreachable or has not responded."
				: "No scanner connection is configured for this site yet.",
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
	scannerConfigured: boolean,
): string {
	if (status === "offline") {
		return scannerConfigured
			? "Offline — scanner unavailable and no snapshot is cached yet."
			: "Offline — scanner connection is not configured.";
	}
	if (status === "delayed") return "Delayed — no cached headlines are available.";
	if (status === "reconnecting") return "Reconnecting — no cached headlines are available.";
	return "No headlines yet.";
}

/** Honest notice shown on the feed when cached items are displayed. */
export function legalWireStatusNotice(status: LegalWireStatus): string | null {
	if (status === "reconnecting") {
		return "Latest refresh failed — showing cached updates.";
	}
	if (status === "delayed") {
		return "Updates are delayed — showing the latest cached snapshot.";
	}
	if (status === "offline") {
		return "Offline — no successful scanner refresh is cached.";
	}
	return null;
}
