import type { APIRoute } from "astro";
import { getLegalWireSnapshot } from "../../lib/legal-wire/runtime.server";
import {
	offlineLegalWireSnapshot,
	toPublicLegalWireSnapshot,
} from "../../lib/legal-wire/service";

export const prerender = false;

/**
 * Public Legal Wire snapshot proxy.
 * Always returns 200 with only public fields; scanner outages never expose
 * raw errors, headers, URLs with credentials, or tokens.
 */
export const GET: APIRoute = async () => {
	const snapshot = await getLegalWireSnapshot().catch(() => offlineLegalWireSnapshot());
	const body = JSON.stringify(toPublicLegalWireSnapshot(snapshot));
	return new Response(body, {
		status: 200,
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": "no-store",
		},
	});
};
