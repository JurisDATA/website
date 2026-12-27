import type { APIRoute } from "astro";
import { handleNewsletterSubscription } from "../../lib/newsletter/api";

export const prerender = false;

/**
 * Public newsletter signup endpoint. POST-only: validates email + explicit
 * consent server-side and calls Acumbamail's addSubscriber API with double
 * opt-in enabled. Secrets never reach the browser.
 */
const handler: APIRoute = ({ request, url }) => handleNewsletterSubscription(request, url);

export const POST = handler;
export const ALL = handler;
