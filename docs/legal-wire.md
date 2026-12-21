# Legal Wire MVP

Legal Wire is a public-only headline feed backed by a server-side source adapter and an in-process cache. It adds:

- a polled `LegalWireTicker` rendered from `src/layouts/Base.astro` (fixed full-width bottom bar by default; `top` is an explicit normal-flow override);
- a public SSR `/legal-wire` feed (`src/pages/legal-wire.astro` + `LegalWireFeed.astro`);
- `GET /api/legal-wire` (`src/pages/api/legal-wire.ts`) serving the cached public snapshot.

**Default source:** approved public projections from the Daily Brief source API (`src/lib/daily-brief-source.server.ts` / `src/lib/daily-brief-source.ts`). Every Daily Brief item is included in Legal Wire **by default** using approved headline metadata (title, dates, section, source name, source URL, language); full `body`, `tags`, and `where` never reach Legal Wire. A valid server-only `LEGAL_WIRE_SCANNER_URL` switches to the optional external scanner adapter instead.

Daily Brief editors can uncheck a per-item checkbox on the private `/daily-brief` page to remove that item from the Legal Wire bar/feed; checkboxes are checked by default. See [Selection checkboxes](#daily-brief-selection-checkboxes) below.

It does **not** add an EmDash plugin, CMS collection/field/taxonomy/seed/menu change, subscriber authentication, subscription gating, or new dependencies/frameworks. Newsletter signup now posts to the site's own `POST /api/newsletter` endpoint, which calls Acumbamail server-side with double opt-in; see [`docs/newsletter-acumbamail.md`](newsletter-acumbamail.md). There are no WebSockets or SSE and the browser never calls the Daily Brief files, Acumbamail, or an external scanner directly.

## Configuration

Configuration is read on the server from environment variables at request time in `src/lib/legal-wire/config.ts`. Only the public projection (`toPublicLegalWireConfig()`) may reach components/HTML. Values are validated with safe defaults:

| Env var | Default | Parsing/validation |
| --- | --- | --- |
| `LEGAL_WIRE_TICKER_POSITION` | `bottom` | `top` or `bottom` (trimmed, case-insensitive); anything else falls back to `bottom`. |
| `LEGAL_WIRE_PREVIEW_COUNT` | `5` | Positive integer; invalid values fall back to `5`. Used for the feed's initial preview and the ticker's latest-headlines slice. |
| `LEGAL_WIRE_REFRESH_INTERVAL_MS` | `60000` | Positive integer; invalid falls back to `60000`; clamped to a minimum of `15000`. Drives client polling and server cache refresh interval. |
| `LEGAL_WIRE_FRESHNESS_THRESHOLD_MS` | `180000` | Positive integer; invalid falls back to `180000`. Age after which cached data is stale (`Delayed`). |
| `LEGAL_WIRE_SCANNER_URL` | unset | **Server-only optional override.** When unset (or not a valid `http(s)` URL), Legal Wire uses the Daily Brief public source. When set, it is a valid `http(s)` URL and switches the source to the external scanner. Never emitted to HTML/JSON/logs/client bundles. |
| `LEGAL_WIRE_SCANNER_TOKEN` | unset | **Server-only optional scanner token.** Sent only to the scanner as `Authorization: Bearer <token>` when scanner mode is active; never emitted to HTML/JSON/logs/client bundles. |
| `LEGAL_WIRE_NEWSLETTER_URL` | unset | Optional public signup URL. Only a credential-free `http(s)` URL renders an additional CTA link; the on-site Acumbamail form works without it. `NEWSLETTER_SIGNUP_URL` is accepted as an alias; `LEGAL_WIRE_NEWSLETTER_URL` wins if both are set. |
| `ACUMBAMAIL_AUTH_TOKEN` | unset | **Server-only secret** for `POST /api/newsletter` (server-side Acumbamail `addSubscriber`). Missing/invalid fails closed with generic `503`; never emitted to HTML/client bundles/logs. |
| `ACUMBAMAIL_LIST_ID` | `1724702` | Target Acumbamail list (`JurisDATA Newsletter`); digits only. |
| `ACUMBAMAIL_API_BASE_URL` | `https://acumbamail.com/api/1/` | Optional credential-free `http(s)` API base override for test stubs. |

`LEGAL_WIRE_SCANNER_URL` and `LEGAL_WIRE_SCANNER_TOKEN` are never put in `PUBLIC_*` variables, data attributes, rendered HTML, `/api/legal-wire` JSON, or client-side modules. `toPublicLegalWireConfig()` strips them explicitly. Do not prefix server secrets with `PUBLIC_`.

## Data sources

### Daily Brief source (default)

`src/lib/legal-wire/runtime.server.ts` calls `createDailyBriefLegalWireReader(dailyBriefSource, ...)`, which reads the server-only Daily Brief source API:

- `dailyBriefSource.getFeed({ audience: "public", limit: 100 })` returns the latest brief's public headline metadata. Daily Brief is default-include: items are public headline metadata unless explicitly `visibility: "private"`; `publicSummary` is only included when explicitly approved. Full `body`, `tags`, and `where` are never projected into Legal Wire.
- Daily Brief item `date` (`YYYY-MM-DD`) maps to `publishedAt` at UTC midnight (`YYYY-MM-DDT00:00:00.000Z`); `publicSummary` (when present) maps to `summary`; `id` is the Daily Brief stable key; `section`, `language`, and non-public fields are not exposed in the Legal Wire item whitelist.
- Items are validated/normalized/sorted newest-first by the shared Legal Wire normalizer; malformed entries are dropped and duplicate ids are removed.

**Freshness:** Daily Brief is not real-time. For Daily Brief snapshots, the API's `lastSuccessfulAt` is the source freshness timestamp — `generatedAt` when present, otherwise the brief date at UTC midnight — **not** the refresh wall-clock time. `LegalWire` status therefore becomes `Delayed` once that source timestamp is older than `LEGAL_WIRE_FRESHNESS_THRESHOLD_MS`; it is never labeled `Live` merely because cached data exists. If every public item is excluded/unchecked, the snapshot has `items: []`, `lastSuccessfulAt: null`, `lastAttemptFailed: false`, and the UI shows honest empty/Offline copy.

Daily Brief JSON files are bundled at build time (`import.meta.glob`) just like the Daily Brief archive. New/changed `daily-brief/data-*.json` files require a rebuild/redeploy; the production runtime does not read the repository filesystem.

### Daily Brief selection checkboxes

The generated private `/daily-brief` page now renders one checkbox per card:

- label: “Usar en la barra Legal Wire” / “Use in the Legal Wire bar”;
- checked by default (all Daily Brief news is eligible for the bar/feed);
- explicit `visibility: "private"` items are unchecked and locked/disabled (hard opt-out in the JSON);
- keyboard focusable, with a polite per-card status message (`Guardando…` / `Guardado` / `No se pudo guardar` and English equivalents);
- the checkbox list is embedded in the generated `daily-brief/archive/*.html` artifact by `daily-brief/build.py` (template in `daily-brief/template.html`).

Toggling a checkbox sends a same-origin request to the private allowlisted endpoint:

- `GET /api/daily-brief/flags?date=YYYY-MM-DD` returns `{ date, flags }` for the current overrides;
- `POST /api/daily-brief/flags` with JSON `{ date, itemId, enabled }` saves one override.

Both endpoints require the existing Daily Brief allowlist (`canViewDailyBrief(Astro.locals.user)`) and return the same plain `404 Not Found` as `/daily-brief` for anonymous or non-allowlisted users, with `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow, noarchive`. POST also requires `Content-Type: application/json`, a same-origin `Origin` when present, and validates `date`/`itemId`/`enabled`.

Overrides are stored in **`<cwd>/data/legal-wire-flags.json`** (production: `/app/data/legal-wire-flags.json`, on the persistent data volume) as `{ "YYYY-MM-DD": { "<itemId>": true|false } }`. No database or CMS schema change is introduced. A missing/corrupt file falls back to defaults (all included); writes use an atomic temp-file rename and serialize in-process. The Legal Wire runtime reader applies stored `false` overrides to filter the Daily Brief feed before mapping; `true` re-enables an unchecked default item. The Daily Brief HTML CSP allows only `connect-src 'self'` for this private checkbox flow.

The generated archive artifact `daily-brief/archive/2026-12-19 Resumen Diario.html` was rebuilt with the checkboxes; all 29 existing Daily Brief items are checked by default. Run `python3 daily-brief/build.py daily-brief/data-YYYY-MM-DD.json YYYY-MM-DD daily-brief/archive --idioma es` after editing data/template and commit the regenerated artifact.

### External scanner adapter (optional override)

The unresolved external scanner contract lives in `src/lib/legal-wire/adapter.ts` + `normalize.ts`; it is only active when `LEGAL_WIRE_SCANNER_URL` is set. The adapter expects:

```http
GET <LEGAL_WIRE_SCANNER_URL>
Accept: application/json
Authorization: Bearer <LEGAL_WIRE_SCANNER_TOKEN>   # only when token is configured
```

Response body: a JSON array of items or `{ "items": [...] }`, each with normalized field names:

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

This is an implementation boundary, **not** a claim about a real scanner schema. When the owner supplies scanner details, change only `adapter.ts` plus fixtures/tests. Fetch timeout is 5 seconds (`DEFAULT_SCANNER_TIMEOUT_MS`). Raw scanner errors, headers, credentials, and tokens are never emitted or logged.

### Normalization rules (`normalize.ts`)

- Exact public item whitelist: `id`, `title`, `url`, `publishedAt`, `source`, optional `summary`. All other source fields/raw payloads are dropped before caching/API output.
- Required: non-empty `id`, `title`, `source`; credential-free `http(s)` `url`; valid parseable `publishedAt` (output normalized to ISO-8601 UTC). Malformed entries are dropped.
- `summary` is optional plain text: scripts/styles/markup are stripped, whitespace collapsed, capped at 1000 characters, and omitted when empty. Components render text via normal escaping/`textContent`, never source HTML.
- Duplicate ids: newest occurrence wins after reverse-chronological sort; equal timestamps preserve input order.
- Results are capped at 100 items (`MAX_LEGAL_WIRE_ITEMS`).

## Cache and API

`createLegalWireService()` keeps the normalized snapshot in process memory (no DB/external cache for Legal Wire):

- Cache TTL is `LEGAL_WIRE_REFRESH_INTERVAL_MS` measured from the last source read attempt. Within the TTL, requests reuse the cached snapshot without re-reading the source.
- Concurrent requests coalesce onto one in-flight read.
- Success updates cached items, `lastSuccessfulAt` (source freshness timestamp for Daily Brief; completion time for scanner), and `lastAttemptFailed: false`.
- Failure (timeout, HTTP error, bad JSON, source exception) keeps the last good items and freshness timestamp, sets `lastAttemptFailed: true`, and waits for the next refresh interval before retrying. Failures before any success leave `items: []`, `lastSuccessfulAt: null`.
- Daily Brief public data absent (`not_found`/all excluded) is a successful read with no public snapshot: `items: []`, `lastSuccessfulAt: null`, `lastAttemptFailed: false`.
- Cache resets on process restart (acceptable for the MVP). Daily Brief flag file overrides are read on each refresh (so changes appear after the next cache refresh/poll).

`GET /api/legal-wire` has `prerender = false`, always returns HTTP `200` with `Cache-Control: no-store`, and returns only:

```json
{
  "items": [
    {
      "id": "2026-12-19:reg:https://example.org/headline",
      "title": "Headline",
      "url": "https://example.org/headline",
      "publishedAt": "2026-12-19T00:00:00.000Z",
      "source": "Example Legal Gazette",
      "summary": "Optional plain-text summary"
    }
  ],
  "lastSuccessfulAt": "2026-12-19T17:30:00.000Z",
  "lastAttemptFailed": false
}
```

Scanner outages/unconfigured or Daily Brief no-public states still return `200`; the API route catches unexpected errors and falls back to an offline snapshot. No raw source errors, headers, credentials, URLs with credentials, or tokens are returned.

## Status semantics

`deriveLegalWireStatus()` applies this precedence (stale data is never `Live`):

1. **Offline** (`offline`): no successful snapshot/freshness timestamp cached.
2. **Delayed** (`delayed`): cached data exists but `now - lastSuccessfulAt > freshnessThresholdMs`. For Daily Brief this uses `generatedAt`/`briefDate`, so old briefs are `Delayed` even when the cache refresh just succeeded.
3. **Reconnecting** (`reconnecting`): cached data is fresh but the latest refresh/browser poll failed.
4. **Live** (`live`): cached data is fresh and the latest refresh succeeded.

The browser polls only `/api/legal-wire` on the configured interval (shared per page so ticker + feed do not double-poll). A failed browser poll is treated as `lastAttemptFailed: true` while retaining the last items/freshness timestamp. Empty/outage states show honest copy inside the reserved ticker strip and feed; no headlines/status are fabricated.

## UI behavior

- **Placement:** `Base.astro` defaults to `LEGAL_WIRE_TICKER_POSITION=bottom`: the ticker is fixed to the bottom of the viewport, spans full width across the whole shell and stacks above the sidebar/menu panel (`z-index: 70`), and reserves matching bottom padding on `.jd-body-col` and `.jd-sidebar` (height measured by `ResizeObserver`; CSS fallback height before hydration). `top` remains available as an explicit env override in normal document flow between topbar and `<main>`. Private `/daily-brief` routes do not use `Base` and remain unchanged.
- **Ticker typography:** uses the global `--font-mono` token from the Astro font pipeline (`JetBrains Mono` configured in `astro.config.mjs`); `theme.css` no longer overrides the global `--font-body`/`--font-heading`/`--font-mono` variables.
- **Ticker:** terminal-inspired one-line marquee using the global mono font/prompt/cursor, latest headlines (up to `LEGAL_WIRE_PREVIEW_COUNT`), status badge (`Live`, `Reconnecting`, `Delayed`, `Offline`), pause/play toggle, and “View live feed” link to `/legal-wire`. Every headline in the ticker (SSR and client-polled copies) links to `/legal-wire` — never directly to the external source.
  - Pulsing dot only when `Live`; reduced motion disables marquee, pulsing, and blinking, hides the duplicated copy, and wraps the primary copy into a readable static ticker.
  - Pausing is manual (`aria-pressed`, accessible label/state); hover/focus-within also pause; manual pause stays paused across updates/polls.
  - No `aria-live` on rotating headlines. The duplicated marquee copy is `aria-hidden`, `inert`, and non-focusable (`tabindex="-1"`). A single polite region announces status changes and genuinely new items after initial load.
- **`/legal-wire` feed:** SSR page using `Base` and `LegalWireFeed`. Renders an initial server snapshot (newest first) in an “Intel Feed” timeline panel (signal icon + decorative dots in the header, vertical timeline rail, color-coded dots, uppercase mono `relative time • source` metadata, and a faded hierarchy for older entries). It shows the latest `N = LEGAL_WIRE_PREVIEW_COUNT` updates, then immediately the inline newsletter CTA in normal document flow, then remaining public updates. Daily Brief items show approved `publicSummary` only when present; timestamps are relative freshness labels derived from `publishedAt` (never the cache refresh clock) with the exact UTC timestamp in `title`. The panel title is “Live Intel Feed” only when the derived status is `live`; otherwise it reads “Intel Feed” so delayed Daily Brief data is not presented as live. Empty/offline states keep the CTA and page usable.
- **Feed motion:** staggered entrance for initial items, animated timeline rail/dots, and new-item flash/slide + updated relative labels when polled snapshots add items. All motion respects `prefers-reduced-motion` and the `[data-reduced-motion="true"]` switch; reduced-motion mode renders static readable content with no animation.
- **Newsletter scroll wall:** on `/legal-wire`, after a short downward scroll (`newsletterWallScrollThreshold`: 280px–560px scaled with viewport height, ~360px on an 800px viewport), a native accessible `<dialog>` opens with a dimmed/blurred backdrop over the page. It has focus management, Escape/close/backdrop/“Continue reading” dismissal, scroll lock, and once-per-session dismissal (`sessionStorage` key `jd:legal-wire-wall-dismissed`). It renders the shared signup form (email, unchecked-by-default explicit consent naming JurisDATA Newsletter with `/privacy` and `/terms` links, hidden honeypot, double-opt-in helper note) that posts only to same-origin `POST /api/newsletter`. Success shows the persistent message “Revisa tu correo y confirma tu suscripción.”; validation/loading/rate-limit/service errors show persistent generic `role="status"` messages without color-only cues. See [`docs/newsletter-acumbamail.md`](newsletter-acumbamail.md). The wall is a client-side engagement prompt only: feed items and `/api/legal-wire` remain public SSR/JSON content; it is not server-side gating.
- **Newsletter CTA:** heading exactly **“Get Legal Engineer in your inbox”** and placement after the feed preview are preserved. It renders the same shared signup form wired to `POST /api/newsletter`; when `LEGAL_WIRE_NEWSLETTER_URL` (or alias `NEWSLETTER_SIGNUP_URL`) is a valid credential-free `http(s)` URL, an additional link to that page is shown. No fake/`#` links are rendered.
- **No `SubscriberAvatarStack`** in this MVP: no verified subscriber images/counts/usage permissions exist. Do not render stock/fake avatars or counts; it may only be added later if verified assets/counts/permissions are supplied.
- **Accessibility/responsiveness:** keyboard-operable links/pause; visible focus; native dialog semantics; existing light/dark semantic tokens; 320px mobile and desktop without horizontal page overflow; one `<main>` and one `<h1>` on the feed.

## Access gating seam (future)

Legal Wire is **public-only** in this MVP: newsletter signup exists via Acumbamail double opt-in, but no subscriber authentication/subscription *gating* system exists and no content gating is implemented. The private `/daily-brief` allowlist, `/api/daily-brief/flags`, and `/api/newsletter` are not subscriber authentication and must not be reused for Legal Wire gating.

If gating is added later, enforce it **server-side** with a real reader/subscriber authentication system before returning gated items from server routes/API; do not rely on CSS/theme, client checks, or hiding links. Keep `/api/legal-wire` and `/legal-wire` consistent with the chosen policy.

## Missing inputs to request from owner

1. **Scanner API details** (`LEGAL_WIRE_SCANNER_URL`/`LEGAL_WIRE_SCANNER_TOKEN`): now **not required** for the default Daily Brief-powered Legal Wire, but still needed only if the optional external scanner override is desired: endpoint URL/path/method, auth header/secret name, response schema/sample, rate limits.
2. **Acumbamail live verification:** `ACUMBAMAIL_AUTH_TOKEN` must be configured in the server env; real-signup/double opt-in verification needs an owner-approved test subscriber address and later removal in Acumbamail. Optional `LEGAL_WIRE_NEWSLETTER_URL` (alias `NEWSLETTER_SIGNUP_URL`) adds a public page link but is not required for the on-site form. See [`docs/newsletter-acumbamail.md`](newsletter-acumbamail.md).
3. **Verified social proof data** (subscriber images, counts, usage permissions) — unavailable, so `SubscriberAvatarStack` is omitted.
4. **Reader authentication/subscription gating system** — unavailable, so all Legal Wire items remain public and gating is documented as a future server-side integration.
5. **Daily Brief public selection:** now default-all via the private checkboxes and `visibility` default public. No existing Daily Brief content was deleted or rewritten; the regenerated HTML artifact includes the checkboxes. If any current headline should not be public, uncheck it in `/daily-brief` (or set `visibility: "private"` in the JSON).

## Tests and verification

- `npm test` runs Node's built-in test runner across `tests/*.test.mjs` and `scripts/daily-brief-source.test.mjs`: Legal Wire normalization, status/freshness precedence, status-aware feed title, relative-time formatting, newsletter wall scroll threshold, ticker feed path, preview/CTA ordering, config validation/clamping/placement, adapter/cache failures (timeout, HTTP error, bad JSON, non-public Daily Brief items, cached fallback, secret/raw-data leakage, coalescing), Daily Brief source/reader mapping, flag store persistence/validation, private flags API auth/CSRF/content-type/error handling, and Acumbamail Newsletter endpoint tests (validation/consent/rate limit/timeout/upstream statuses/secrets non-leakage).
- `npm run build`, `git diff --check`, and `npm run typecheck` (compare against the documented 60-error legacy baseline; do not fix unrelated files).
- Browser checks in the PR: bottom fixed full-width placement above the sidebar with content/sidebar bottom padding, keyboard-only pause/play/links/focus, reduced motion, 320px mobile + desktop, light/dark contrast, global JetBrains Mono font loading, scanner outage/unconfigured + Daily Brief default/Delayed state, checkbox toggle persistence, newsletter form consent/loading/success/error states with no browser calls to Acumbamail, and regression of existing routes + anonymous `/daily-brief`/`/api/daily-brief/flags` 404s.
