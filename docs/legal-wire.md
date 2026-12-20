# Legal Wire MVP

Legal Wire is a public-only headline feed backed by a server-side scanner adapter and an in-process cache. It adds:

- a polled `LegalWireTicker` rendered from `src/layouts/Base.astro` in normal document flow;
- a public SSR `/legal-wire` feed (`src/pages/legal-wire.astro` + `LegalWireFeed.astro`);
- `GET /api/legal-wire` (`src/pages/api/legal-wire.ts`) serving the cached public snapshot.

It does **not** add an EmDash plugin, CMS collection/field/taxonomy/seed/menu change, newsletter backend, subscriber authentication, subscription gating, or new dependencies/frameworks. There are no WebSockets or SSE and the browser never calls the scanner directly.

## Configuration

Configuration is read on the server from environment variables at request time in `src/lib/legal-wire/config.ts`. Only the public projection (`src/lib/legal-wire/config.ts#toPublicLegalWireConfig`) may reach components/HTML. Values are validated with safe defaults:

| Env var | Default | Parsing/validation |
| --- | --- | --- |
| `LEGAL_WIRE_TICKER_POSITION` | `top` | `top` or `bottom` (trimmed, case-insensitive); anything else falls back to `top`. |
| `LEGAL_WIRE_PREVIEW_COUNT` | `5` | Positive integer; invalid values fall back to `5`. Used for the feed's initial preview and the ticker's latest-headlines slice. |
| `LEGAL_WIRE_REFRESH_INTERVAL_MS` | `60000` | Positive integer; invalid falls back to `60000`; clamped to a minimum of `15000`. Drives client polling and server cache refresh retry interval. |
| `LEGAL_WIRE_FRESHNESS_THRESHOLD_MS` | `180000` | Positive integer; invalid falls back to `180000`. Age after which cached data is stale (`Delayed`). |
| `LEGAL_WIRE_SCANNER_URL` | unset | **Server-only.** Must be a valid `http(s)` URL; otherwise Legal Wire is unconfigured/Offline. Never emitted to HTML/JSON/logs/client bundles. |
| `LEGAL_WIRE_SCANNER_TOKEN` | unset | **Server-only and optional.** Sent only to the scanner as `Authorization: Bearer <token>` by the adapter; never emitted to HTML/JSON/logs/client bundles. |
| `LEGAL_WIRE_NEWSLETTER_URL` | unset | Public signup URL. Only a credential-free `http(s)` URL renders the CTA link. `NEWSLETTER_SIGNUP_URL` is accepted as an alias; `LEGAL_WIRE_NEWSLETTER_URL` wins if both are set. |

`LEGAL_WIRE_SCANNER_URL` and `LEGAL_WIRE_SCANNER_TOKEN` are never put in `PUBLIC_*` variables, data attributes, rendered HTML, `/api/legal-wire` JSON, or client-side modules. `toPublicLegalWireConfig()` strips them explicitly. Do not prefix server secrets with `PUBLIC_`.

## Server adapter and normalized contract

Files under `src/lib/legal-wire/`:

| File | Role |
| --- | --- |
| `types.ts` | Public item/snapshot/config types. |
| `config.ts` | Env parsing/defaults/clamping and public projection. |
| `adapter.ts` | Server-only scanner request + isolated raw-payload mapping. |
| `normalize.ts` | Pure validation/normalization/dedupe/sort/whitelist. |
| `service.ts` | Process-memory cache, refresh coalescing, failure fallback. |
| `status.ts` | Pure status/freshness precedence and honest copy helpers. |
| `feed.ts` | Pure preview splitting, CTA section ordering, timestamp formatting. |
| `client.ts` | Browser polling of `/api/legal-wire` and DOM updates for ticker/feed. |

### Unresolved scanner contract (current placeholder boundary)

The repository has no external scanner implementation or API schema. The owner must supply:

1. endpoint URL/path/method;
2. authentication header/secret name and token format;
3. sample response or JSON schema;
4. rate limits.

Until then, `src/lib/legal-wire/adapter.ts` implements against this documented normalized contract and test fixtures:

```http
GET <LEGAL_WIRE_SCANNER_URL>
Accept: application/json
Authorization: Bearer <LEGAL_WIRE_SCANNER_TOKEN>   # only when token is configured
```

The response body is either a JSON array of item objects or `{ "items": [ ... ] }`. Each raw item is expected to use the normalized field names:

```json
{
  "items": [
    {
      "id": "wire-001",
      "title": "Headline",
      "url": "https://example.org/headline",
      "publishedAt": "2026-12-20T14:00:00Z",
      "source": "Example Legal Gazette",
      "summary": "Optional plain-text summary"
    }
  ]
}
```

This is an implementation boundary, **not** a claim about the real production scanner schema. All raw envelope/field mapping is isolated in `extractRawScannerItems()`, `mapRawScannerItem()`, and `buildScannerRequestHeaders()` in `adapter.ts`; when the owner provides the real contract, change only `adapter.ts` plus fixtures/tests.

### Normalization rules (`normalize.ts`)

- Each item is mapped to the exact public whitelist: `id`, `title`, `url`, `publishedAt`, `source`, and optional `summary`. All other fields/raw payloads are dropped before caching/API output.
- Required: non-empty `id`, `title`, `source`; `url` must be a credential-free `http(s)` URL; `publishedAt` must parse as a valid date (output normalized to ISO-8601 UTC). Malformed entries are dropped.
- `summary` is optional plain text: markup/scripts/styles are stripped and whitespace is collapsed; it is capped at 1000 characters and omitted when empty. Components render text via normal escaping/`textContent`, never scanner HTML.
- Duplicate ids are removed after sorting newest-first, keeping the newest occurrence; ties keep input order.
- Results are capped at 100 items (`MAX_LEGAL_WIRE_ITEMS`).

### Cache and API

`createLegalWireService()` keeps the normalized snapshot in process memory (no DB/external cache):

- Cache TTL is `LEGAL_WIRE_REFRESH_INTERVAL_MS` measured from the last scanner attempt. Within the TTL, requests reuse the cached snapshot without fetching the scanner.
- Concurrent requests coalesce onto one in-flight scanner fetch.
- A successful fetch replaces the cached items and sets `lastSuccessfulAt` to the completion time and `lastAttemptFailed: false`.
- A failed fetch (timeout, HTTP error, bad JSON, network error, abort) keeps the last good items and `lastSuccessfulAt`, sets `lastAttemptFailed: true`, and waits for the next refresh interval before retrying. Failures before any success leave `items: []` and `lastSuccessfulAt: null`.
- Scanner fetch timeout is 5 seconds (`DEFAULT_SCANNER_TIMEOUT_MS`). Failures never include raw scanner errors, headers, response bodies, URLs with credentials, or tokens, and nothing sensitive is logged.
- Cache resets on process restart (acceptable for the MVP).

`GET /api/legal-wire` has `prerender = false`, always returns HTTP `200` with `Cache-Control: no-store`, and returns only:

```json
{
  "items": [
    {
      "id": "wire-001",
      "title": "Headline",
      "url": "https://example.org/headline",
      "publishedAt": "2026-12-20T14:00:00.000Z",
      "source": "Example Legal Gazette",
      "summary": "Optional plain-text summary"
    }
  ],
  "lastSuccessfulAt": "2026-12-20T14:01:00.000Z",
  "lastAttemptFailed": false
}
```

When the scanner is unconfigured or failing with no cache, the endpoint still returns `200` with `items: []`, `lastSuccessfulAt: null`, and `lastAttemptFailed: true`. The API route catches unexpected errors and falls back to that offline snapshot.

## Status semantics

`deriveLegalWireStatus()` applies this precedence (stale data is never `Live`):

1. **Offline** (`offline`): no successful snapshot cached (`lastSuccessfulAt` null/invalid) — includes unconfigured scanner or failure before first success.
2. **Delayed** (`delayed`): cached data exists but `now - lastSuccessfulAt > freshnessThresholdMs`.
3. **Reconnecting** (`reconnecting`): cached data is fresh but the latest refresh/poll failed.
4. **Live** (`live`): cached data is fresh and the latest refresh succeeded.

The browser polls only `/api/legal-wire` on the configured interval (shared per page so ticker + feed do not double-poll). A failed browser poll is treated as `lastAttemptFailed: true` while retaining the last items/timestamp. Empty/outage states show honest copy inside the reserved ticker strip and feed; no headlines/status are fabricated.

## UI behavior

- **Placement:** `Base.astro` renders `LegalWireTicker` in normal document flow based on `LEGAL_WIRE_TICKER_POSITION`:
  - `top`: between the topbar and `<main>` (above `<main>`);
  - `bottom`: after `</main>` and before the footer.
  It is never fixed/sticky and reserves its own space. Private `/daily-brief` routes do not use `Base` and remain unchanged.
- **Ticker:** terminal-inspired one-line marquee using the existing mono font/prompt/cursor, latest headlines as links, status badge (`Live`, `Reconnecting`, `Delayed`, `Offline`), pause/play toggle, and “View live feed” link to `/legal-wire`.
  - A pulsing dot appears only when `Live`.
  - Pausing is manual (`aria-pressed`, accessible label/state); hover/focus-within also pauses; manual pause stays paused across updates.
  - `prefers-reduced-motion` disables marquee, pulsing, blinking, hides the duplicated copy, and wraps the primary copy into a readable static ticker.
  - No `aria-live` on rotating headlines. The duplicated marquee copy is `aria-hidden`, `inert`, and its links have `tabindex="-1"`. A single polite region announces status changes and genuinely new items after initial load.
- **`/legal-wire` feed:** SSR page using `Base` and `LegalWireFeed`. It renders an initial server snapshot (newest first), shows the latest `N = LEGAL_WIRE_PREVIEW_COUNT` updates, then immediately renders the inline newsletter CTA in normal document flow, then the remaining public updates. Empty/offline/loading states keep the CTA and page usable. Because the server awaits the initial snapshot before rendering, there is no client-only loading skeleton; when no successful snapshot exists yet the reserved strip/feed shows honest Offline or empty copy and keeps polling.
- **Newsletter CTA:** heading is exactly **“Get Legal Engineer in your inbox”**. When `LEGAL_WIRE_NEWSLETTER_URL` (or alias `NEWSLETTER_SIGNUP_URL`) is a valid credential-free `http(s)` URL, the CTA renders a link to it. When unset, the CTA section/heading still renders without a fake or `#` link and shows honest unavailable copy; set the real signup URL to enable the link.
- **No `SubscriberAvatarStack` in this MVP:** no verified subscriber images, counts, or usage permissions exist. Do not render stock/fake avatars or subscriber counts. It may only be added later if the owner supplies verified subscriber images, counts, and explicit usage permissions.
- **Accessibility/responsiveness:** keyboard-operable links and pause/play with visible focus states; existing light/dark semantic tokens for contrast; usable at 320px with no horizontal page overflow; one `<main>` and one `<h1>` on the feed page.

## Access gating seam (future)

Legal Wire is **public-only** in this MVP: no subscriber authentication/subscription system exists, and no gating is implemented. EmDash admin login and the three-account `/daily-brief` allowlist are not reader/subscriber authentication and must not be reused for Legal Wire.

If gating is added later, enforce it **server-side** with a real reader/subscriber authentication system:

- gate before data is returned from the server route/API (separate public vs. gated snapshots if needed);
- do not rely on CSS/theme (`light`/`dark`), client-side checks, or hiding links;
- keep `/api/legal-wire` and `/legal-wire` consistent with the chosen policy (e.g., public preview items vs. server-only gated items);
- keep the gating seam server-side rather than adding auth logic to client polling.

## Missing inputs to request from owner

1. **Scanner API details** for `LEGAL_WIRE_SCANNER_URL` / `LEGAL_WIRE_SCANNER_TOKEN`: endpoint URL/path/method, auth header/secret name, sample response or JSON schema, rate limits. Until supplied, the adapter boundary + fixtures are used and production stays unconfigured/Offline.
2. **Real newsletter signup URL** for `LEGAL_WIRE_NEWSLETTER_URL` (alias `NEWSLETTER_SIGNUP_URL`); until supplied, the CTA heading has no link.
3. **Verified social proof data** (subscriber images, counts, usage permissions) — unavailable, so `SubscriberAvatarStack` is omitted.
4. **Reader authentication/subscription system** — unavailable, so all items stay public and gating is documented as a future server-side integration.

## Tests and verification

- `npm test` runs Node's built-in test runner (`tests/*.test.mjs`) against pure helpers/fixtures: normalization, status/freshness precedence, preview/CTA ordering, config validation/clamping/placement, and adapter/cache failure paths (timeout, HTTP error, bad JSON, unconfigured URL, cached stale fallback, secret/raw-data leakage, coalescing).
- `npm run build`, `git diff --check`, and `npm run typecheck` (compare against the documented 60-error legacy baseline; do not fix unrelated files).
- Browser checks documented in the PR: top/bottom placement without overlap, keyboard-only pause/play/links/focus, reduced motion, 320px mobile + desktop, light/dark contrast, scanner outage/unconfigured state, and regression of existing pages + anonymous `/daily-brief` 404.
