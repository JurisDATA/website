/**
 * Small in-memory sliding-window rate limiter for the public newsletter
 * endpoint. No external store or dependency; state resets on process restart.
 */

export interface RateLimitDecision {
	allowed: boolean;
	retryAfterSeconds: number;
}

export interface RateLimiter {
	check(key: string, nowMs?: number): RateLimitDecision;
}

export interface RateLimiterOptions {
	windowMs: number;
	maxPerKey: number;
	maxGlobal: number;
	maxKeys?: number;
}

const DEFAULT_MAX_KEYS = 5000;

function prune(times: number[], cutoffMs: number): number[] {
	let start = 0;
	while (start < times.length && times[start] <= cutoffMs) start += 1;
	return start > 0 ? times.slice(start) : times;
}

export function createMemoryRateLimiter(options: RateLimiterOptions): RateLimiter {
	const { windowMs, maxPerKey, maxGlobal } = options;
	const maxKeys = options.maxKeys ?? DEFAULT_MAX_KEYS;
	if (
		!Number.isFinite(windowMs) ||
		windowMs <= 0 ||
		!Number.isFinite(maxPerKey) ||
		maxPerKey <= 0 ||
		!Number.isFinite(maxGlobal) ||
		maxGlobal <= 0
	) {
		throw new TypeError("Invalid newsletter rate limiter options");
	}
	const buckets = new Map<string, number[]>();
	let globalHits: number[] = [];

	function retryAfter(times: number[], nowMs: number): number {
		const oldest = times[0] ?? nowMs;
		return Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
	}

	function pruneStale(cutoffMs: number): void {
		for (const [key, times] of buckets) {
			const next = prune(times, cutoffMs);
			if (next.length > 0) buckets.set(key, next);
			else buckets.delete(key);
		}
	}

	return {
		check(key: string, nowMs: number = Date.now()): RateLimitDecision {
			const currentMs = Number.isFinite(nowMs) ? nowMs : Date.now();
			const cutoffMs = currentMs - windowMs;
			globalHits = prune(globalHits, cutoffMs);
			const existing = prune(buckets.get(key) ?? [], cutoffMs);
			if (existing.length > 0) buckets.set(key, existing);
			else buckets.delete(key);

			if (existing.length >= maxPerKey) {
				return { allowed: false, retryAfterSeconds: retryAfter(existing, currentMs) };
			}
			if (globalHits.length >= maxGlobal) {
				return { allowed: false, retryAfterSeconds: retryAfter(globalHits, currentMs) };
			}

			existing.push(currentMs);
			globalHits.push(currentMs);
			buckets.set(key, existing);

			if (buckets.size > maxKeys) {
				pruneStale(cutoffMs);
				if (buckets.size > maxKeys) {
					for (const bucketKey of buckets.keys()) {
						if (buckets.size <= maxKeys) break;
						buckets.delete(bucketKey);
					}
				}
			}

			return { allowed: true, retryAfterSeconds: 0 };
		},
	};
}
