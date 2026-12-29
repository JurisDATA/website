# JurisDATA Website Architecture

> **Baseline:** `main` at `15ecef8` (2026-12-28). This document describes what the repository defines today and the documented open decisions and gaps in §12. It is not a future roadmap; new architecture decisions belong in a separate review.
>
> **Source-of-truth order** for design and implementation: final Miro designs and fix comments → final brand rules (`design/brand/DESIGN.md`) → `design/IMPLEMENTATION.md` and the route/content matrices → Stitch HTML/CSS. Operational and feature details remain in the linked docs at the end of this file.

## 1. System at a glance

JurisDATA is a server-rendered public website with an EmDash CMS, a private internal Daily Brief, a public Legal Wire headline feed, and an Acumbamail newsletter signup. It runs on Hetz1 behind nginx at `https://jurisdata.me`.

```mermaid
flowchart LR
  Browser["Browser"] --> Nginx["nginx / HTTPS"]
  Nginx --> Astro["Astro SSR app"]
  Astro --> EmDash["EmDash CMS"]
  EmDash --> SQLite["SQLite: data/data.db"]
  EmDash --> Uploads["Local media: uploads/"]
  Astro --> Bundles["Build-time Daily Brief bundles"]
  Astro --> LegalWire["Legal Wire service (in-process cache)"]
  LegalWire --> DailyBriefSource["Daily Brief public projection"]
  LegalWire -. optional env override .-> Scanner["External scanner"]
  Browser -->|"GET /api/legal-wire"| LegalWire
  Browser -->|"POST /api/newsletter"| Newsletter["Astro /api/newsletter"]
  Newsletter --> Acumbamail["Acumbamail addSubscriber"]
  GitHub["GitHub Actions on main"] -->|"Tailscale SSH + deploy wrapper"| Hetz1["Hetz1 deploy script"]
  Hetz1 --> Astro
```

**Primary capabilities**

- Public editorial and reference routes: Home, Legaton, Intelligence (`/posts`), Monitoring, Cine, Skills, Marketplace, Guides, FAQ, API Docs, About, Terms, Privacy, Transparency, Fun, search, RSS, and 404.
- EmDash admin and content editing at `/_emdash/admin`.
- Private Daily Brief at `/daily-brief` and `/daily-brief/YYYY-MM-DD`.
- Public Legal Wire at `/legal-wire`, with a ticker in the global shell and `GET /api/legal-wire`.
- Public newsletter signup on `/legal-wire` through `POST /api/newsletter` → Acumbamail double opt-in.
- Automated code deployment from `main` to Hetz1 through GitHub Actions.

**Explicitly bounded behavior**

- No fake live audits, compliance levels, terminal streams, chat answers, prices, stock, payment results, or global leaderboards.
- Unavailable integrations (Legaton chat/sessions/document generation, checkout/download, live telemetry, subscriber authentication/gating) render an empty/owner-blocked state or are omitted.
- Legal, privacy, team, impact, endpoint, and classification claims require owner-approved copy.
- UI copy defaults to Spanish (`lang="es"`).

## 2. Technology stack and runtime

| Layer | Defined implementation |
|---|---|
| Framework | Astro `7.5.2`, `output: "server"`, `@astrojs/node` standalone adapter. SSR only; no static route generation. |
| CMS | EmDash `1.8.0` with `@emdash-cms/plugin-audit-log` enabled. |
| Database | Local SQLite at `file:./data/data.db` through `emdash/db` `sqlite()`. |
| Media | Local storage at `./uploads`, public base URL `/_emdash/api/media/file`. |
| Content loading | `src/live.config.ts` defines the `_emdash` live content collection with `emdashLoader()`. Routes call EmDash query helpers at request time. |
| Fonts | Astro build-time Google font provider in `astro.config.mjs`: Poppins (`--font-body`), Josefin Sans (`--font-heading`), JetBrains Mono (`--font-mono`). Loaded with `<Font>` in `Base.astro`; no runtime font stylesheets or icon fonts. |
| Images | Astro image service with constrained layout and responsive styles. |
| Other dependencies | `@astrojs/react` and React 19 are installed; `mysql2` supports WordPress migration tooling (`scripts/wp-to-emdash.js`). |
| Container | Multi-stage `Dockerfile` on `node:22-slim`. Runtime ships `dist/`, `node_modules/`, `package.json`, `seed/`, and `.emdash/`; source is not mounted. Listens on `0.0.0.0:4321`. |
| App server | `npm start` → `node ./dist/server/entry.mjs`. |

### Rendering and client model

- `src/pages/**/*.astro` are server-rendered EmDash consumers. They query entries, collections, taxonomies, search, menus, settings, and SEO metadata during SSR.
- Page data is not fetched in the browser. Client JavaScript is limited to shell behavior, interactive UI components, the Snake game, Legal Wire polling, newsletter form enhancement, and private Daily Brief checkbox actions.
- Search and filter forms use GET parameters (`q`, `category`, `sector`, `range`) so state is shareable, reload-safe, and server-rendered.
- Dynamic routes decode slugs with EmDash helpers, return the site 404 for missing/invalid entries, and never expose drafts publicly.
- `getSiteSettings()` resolves identity through `resolveBlogSiteIdentity()` with safe title/tagline fallbacks. `backendFallback()` logs optional backend failures and supplies explicit safe fallbacks; required queries do not silently swallow failures.

## 3. Repository map

| Area | Paths |
|---|---|
| Global shell and styles | `src/layouts/Base.astro`, `src/styles/tokens.css`, `src/styles/theme.css` |
| UI primitives | `src/components/ui/*` (`Card`, `Button`, `Chip`, `Cta`, `EmptyState`, `FilterBar`, `Icon`, `Prose`, `Accordion`, `Tabs`, `TocNav`, `RiskMeter`, charts, tables, fields) |
| Page blocks | `src/components/blocks/*`, `registry.ts`, `PageBlocks.astro` |
| Legal Wire UI | `src/components/legal-wire/*` (`LegalWireTicker`, `LegalWireFeed`, `LegalWireFeedItem`) |
| Newsletter UI | `src/components/newsletter/NewsletterSignupForm.astro` |
| Routes | `src/pages/**` |
| Feature libraries | `src/lib/daily-brief-*`, `src/lib/legal-wire/*`, `src/lib/newsletter/*` |
| Utilities | `src/utils/backend.ts`, `site-identity.ts`, `image.ts`, `nav.ts`, `reading-time.ts`, `html-to-portable-text.ts` |
| Schema and seed | `seed/seed.json` (authoritative fresh-DB seed), `emdash-env.d.ts` (generated; never hand-edit), `seed/wayback-import.json` (non-authoritative legacy data) |
| Design references | `design/` (Miro, Stitch, 21 page docs, brand tokens, verification contract; not shipped) |
| Issue and agent docs | `AGENTS.md`, `Skills/jurisdata-web/SKILL.md`, `Skills/resumen-diario-noticias/SKILL.md` |
| PR review workflow | `Skills/judge/SKILL.md`, `Skills/revision-pr-jurisdata/SKILL.md` |
| Daily Brief | `daily-brief/` (`template.html`, `build.py`, `data-YYYY-MM-DD.json`, `archive/`, `README.md`) |
| Existing feature docs | `docs/ci-deploy.md`, `docs/legal-wire.md`, `docs/newsletter-acumbamail.md` |
| Migration and tests | `scripts/wp-to-emdash.js`, `tests/*.test.mjs`, `scripts/daily-brief-source.test.mjs` |
| CI/CD | `.github/workflows/ci-hetz1.yml`, `scripts/deploy-hetz1.sh`, `scripts/hetz1-deploy-remote.sh` |
| Runtime config | `astro.config.mjs`, `Dockerfile`, `package.json`, `tsconfig.json` |

## 4. Content model and EmDash schema

`seed/seed.json` defines the complete EmDash model for fresh databases. Initial collection fields include the built-in publication metadata, IDs, slugs, drafts/revisions/search/SEO behavior described by EmDash. The custom fields below are the ones the site consumes.

### 4.1 Collections

| Collection | Custom fields | Supports | Primary public routes |
|---|---|---|---|
| `posts` | `title` (required, searchable), `featured_image`, `content` (PortableText, searchable), `excerpt`, `risk_level` (`low`, `medium`, `high`, `critical`) | drafts, revisions, search, SEO; comments enabled | `/posts`, `/posts/[slug]`, `/category`, `/category/[slug]`, `/tag/[slug]` |
| `pages` | `title` (required, searchable), `content` (PortableText, searchable), `excerpt`, `template` (`default`, `home`, `legaton`, `terms`, `privacy`, `transparency`, `api_docs`, `about`, `guide`; default `default`), `guide_category` (`skills`, `integrations`, `prompt-engineering`, `legal`), `layout` (blocks, max 20) | drafts, revisions, search, SEO | Fixed pages `/`, `/legaton`, `/terms`, `/privacy`, `/transparency`, `/api-docs`, `/about`; `/guides`; generic `/pages/[slug]` |
| `products` | `title` (required, searchable), `featured_image`, `content` (PortableText, searchable), `excerpt`, `price`, `sale_price`, `currency` (default `COP`), `protocol_version`, `jurisdiction`, `complexity` (`introductory`, `intermediate`, `advanced`), `word_count`, `file_formats` (`pdf`, `docx`, `txt`, `md`), `popularity` (integer, indexed), `preview_content` (PortableText) | drafts, revisions, search, SEO | `/marketplace`, `/products/[slug]` |
| `skills` | `title` (required, searchable), `excerpt`, `content` (PortableText, searchable), `featured_image`, `skill_version`, `complexity` (`introductory`, `intermediate`, `advanced`), `duration_minutes` (integer, indexed), `availability` (`available`, `beta`, `awaiting_unlock`) | drafts, revisions, search, SEO | `/skills`, `/skills/[slug]`; collection is `routable: false` and detail panels stay on the category route |
| `news` | `title` (required, searchable), `excerpt`, `featured_image`, `content` (PortableText, searchable), `risk_level` (`low`, `medium`, `high`, `critical`) | drafts, revisions, search, SEO | `/monitoring`, `/monitoring/[slug]` |
| `cinema_reviews` | `title` (required, searchable), `movie_title` (required), `release_year`, `excerpt`, `featured_image`, `content` (PortableText, searchable), `privacy_score`, `ai_rights_index` | drafts, revisions, search, SEO | `/cine`, `/cine/[slug]` |
| `faqs` | `question` (required, searchable), `answer` (required PortableText, searchable), `category` (`billing`, `technical`, `legal`, `security`; required) | drafts, revisions, search | `/faq` |

### 4.2 Taxonomies

| Taxonomy | Hierarchical | Collection | Seed terms |
|---|---:|---|---|
| `category` | Yes | `posts` | 4 terms (`regulacion-ia`, `privacidad-datos`, `gobernanza`, `ciberseguridad`) |
| `tag` | No | `posts` | 4 terms (`ia`, `compliance`, `contratos`, `datos`) |
| `product_category` | No | `products` | 4 terms (`corporativo`, `litigio`, `propiedad-intelectual`, `compliance`) |
| `skill_category` | Yes | `skills` | 9 terms (`contratos`, `datos-personales`, `compliance`, `laboral`, `societario`, `tributario`, `litigio`, `propiedad-intelectual`, `migratorio`) |
| `sector` | No | `news` | 6 terms (`salud`, `financiero`, `construccion`, `telecomunicaciones`, `tecnologia`, `publico`) |

**Legacy live-data rule:** production products currently use `product_cat` (legacy taxonomy, 9 terms), while `product_category` has no live assignments. Marketplace and product detail fall back to `product_cat` when `product_category` is empty. Do not seed `product_category` terms on live without migrating product assignments.

### 4.3 Page blocks

`pages.layout` uses versioned block types registered in `src/components/blocks/registry.ts`:

| Block | Purpose |
|---|---|
| `hero` | Eyebrow, heading, body, optional image, primary/secondary CTA label and URL |
| `rich_text` | PortableText body |
| `cta` | Heading, PortableText body, link label and URL |
| `metric_grid` | Heading plus repeater of label/value/note items |
| `terminal_panel` | Title and PortableText/code content |
| `chart` | Title, description, chart type (`heatmap`, `radar`, `bar`), repeater of label/value items |

Unknown block types render `MissingBlock`. Home separates `hero` blocks from tail blocks. Charts and data visuals require text alternatives and real/approved data.

### 4.4 Menus, settings, widgets, and seed rules

- CMS-managed menus: `primary` (8 seed items: Home, Legaton, Skills, Intelligence, Monitoreo, Cine, Marketplace, Guías), `footer` (8 seed items: Términos, Privacidad, API Docs, Guías, FAQ, About, Transparencia, Fun), and optional `social` (render only real owner-supplied URLs).
- Widget areas `sidebar` and `footer` are retained. Site title, tagline, logo, favicon, date format, timezone, and SEO defaults come from EmDash settings/media.
- `seed/seed.json` is the single authoritative seed, selected by `package.json#emdash.seed`. It initializes fresh databases; deployment does not evolve an existing database.
- Fresh-seed sample content includes fixed pages (11 `pages` entries including `home` and 4 guides), 5 posts, 5 products, 8 skills, 5 news items, 4 cinema reviews, and 6 FAQs. Sample entries are for fresh/local setup only.
- Seed `defaultLocale` is `es`; production is configured with locale `en`. Never run the raw seed against production. Live imports/migrations must use a filtered seed with `defaultLocale: "en"` and menu `.locale: "en"` unless the site locale is intentionally migrated.
- Schema evolution is additive only unless the owner explicitly approves destructive work. Never hand-edit `emdash-env.d.ts`; regenerate it from the active schema.
- Any production schema/content write requires explicit owner approval, a backup, and a disposable-copy rehearsal. Apply additive schema before code that reads new fields; reverse the order for future removals.
- `seed/wayback-import.json` is legacy sample data, not live content.

## 5. Routes and API surface

### 5.1 Public and supporting routes

| Route | Implementation and data source |
|---|---|
| `/` | `src/pages/index.astro`; fixed `pages` entry `home` (`layout` blocks) plus latest published skills, news, posts, products, skills categories, guide count, and site identity. |
| `/legaton` | `src/pages/legaton.astro`; fixed `pages` entry `legaton`, guides list, and `Base` with `footerMenu={false}`. Unavailable session/chat data uses empty states. |
| `/posts` | `src/pages/posts/index.astro`; `posts` collection with GET `q` and `category` filters, category terms, and term assignments. |
| `/posts/[slug]` | `src/pages/posts/[slug].astro`; single post with SEO, preview/edit hooks, PortableText, media, byline/terms, optional `risk_level`, and related posts. |
| `/category`, `/category/[slug]` | Category overview and archive backed by the `category` taxonomy and published posts. |
| `/tag/[slug]` | Tag archive backed by the `tag` taxonomy. |
| `/monitoring`, `/monitoring/[slug]` | `news` collection and `sector` taxonomy; GET `q`, `sector`, and `range=all|today|7d|30d` filters; detail route returns 404 for missing/invalid entries. |
| `/cine`, `/cine/[slug]` | `cinema_reviews` collection; list and detail routes with optional poster, scores, and PortableText. |
| `/skills` | `skills` index grouped by `skill_category` terms with real counts. |
| `/skills/[slug]` | Category detail using `getTerm("skill_category", slug)` and published skills filtered by term. Unknown term returns 404. |
| `/marketplace` | `products` collection; GET `q` and `category` filters; filters blank-title products; falls back to legacy `product_cat`; displays popularity, latest, prices, and real category counts. |
| `/products/[slug]` | Product detail; 404 for missing or whitespace-only titles; renders metadata, preview, price/currency, and owner-blocked acquisition state when checkout/download is absent. |
| `/faq` | `faqs` collection; GET `q` and `category` filters; categorized accordions; empty/no-result states. |
| `/guides` | `pages` collection filtered by `template: "guide"`; GET `q` and `category` filters; anchored sections. |
| `/about`, `/terms`, `/privacy`, `/transparency`, `/api-docs` | Fixed `pages` entries with dedicated templates; approved copy only. |
| `/pages/[slug]` | Generic PortableText page renderer for non-fixed pages. |
| `/search` | `search(q, { collections, limit: 30 })` across `posts`, `pages`, `products`, `skills`, `news`, `cinema_reviews`, `faqs`; maps results to canonical routes and anchors. |
| `/fun` | Static Snake game; optional scores stay local in `localStorage`; no global leaderboard. |
| `/rss.xml` | Latest 20 posts, XML-escaped, `Cache-Control: public, max-age=3600`. |
| `/legal-wire` | Public SSR Legal Wire feed using `Base` and `LegalWireFeed`. |
| `/daily-brief`, `/daily-brief/[date]` | Private Daily Brief routes; exact date format `YYYY-MM-DD`; non-allowlisted, anonymous, invalid-date, and missing-date requests get the same plain 404. |
| `/404` | Site 404 using the global shell. |
| `/_emdash/admin` | EmDash admin; redirects unauthenticated users (`302` in deploy smoke checks). EmDash APIs and media endpoints are provided by the CMS integration. |

Public route template coverage is defined by `design/agent/ROUTE-MATRIX.md`: 21 design templates map to the canonical routes above, plus supporting `/category/[slug]`, `/tag/[slug]`, `/pages/[slug]`, `/search`, `/404`, and `/rss.xml`.

### 5.2 API route handlers

| Endpoint | Contract |
|---|---|
| `GET /api/legal-wire` | Server-rendered JSON snapshot. Always returns HTTP `200` with `Cache-Control: no-store` and public fields only: `{ items, lastSuccessfulAt, lastAttemptFailed }`. Never returns source secrets, raw errors, headers, or credentials. |
| `POST /api/newsletter` | Public signup handler. Accepts JSON or native form (`application/x-www-form-urlencoded`), validates email/consent, enforces same-origin/content-type/size/rate guards, and calls Acumbamail server-side. Non-POST returns `405` with `Allow: POST`. JSON and no-JS HTML responses send `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`. |
| `GET /api/daily-brief/flags?date=YYYY-MM-DD` | Private allowlisted endpoint returning `{ date, flags }` overrides. Same plain 404 and private headers as `/daily-brief` for unauthorized callers. |
| `POST /api/daily-brief/flags` | Private allowlisted endpoint accepting JSON `{ date, itemId, enabled }`; requires `Content-Type: application/json`, same-origin `Origin` when present, and validates inputs. Persists to `data/legal-wire-flags.json`. |

All handlers set `prerender = false` and run server-side. Browser callers never call Acumbamail, the external scanner, or Daily Brief files directly.

## 6. Global shell and design system

### Brand and tokens

- Brand palette: dark blue `#1c1b40`, purple `#5a42a3`, lilac `#baaee9`, teal `#34dca2`, light gray `#f1f2f4`, ultra-light lilac `#e4e4f2`.
- `src/styles/tokens.css` is the base token layer; `src/styles/theme.css` overrides it with the JurisDATA theme.
- Dark is the default when no preference cookie exists. `theme=light|dark|system` persists in a cookie; `system` follows `prefers-color-scheme`.
- Light mode = public information (dark teal semantic brand `#096a57`); dark mode = private information (dark blue base, lilac semantic brand `#baaee9`). This is visual classification only, never authorization.
- Contrast-corrected semantic tokens are defined in `theme.css` (including light muted `#5a5778`; light brand `#096a57`; purple reserved for decorative use on dark blue). `light-dark()` plus `@supports` fallbacks are preserved.
- Typography: Josefin Sans headings, Poppins body, JetBrains Mono code/metadata, loaded by the Astro font pipeline.

### Shell (`src/layouts/Base.astro`)

- Props: `title`, `pageTitle`, `description`, `image`, `canonical`, `robots`, `type`, `publishedTime`, `modifiedTime`, `author`, `content`, `footerMenu` (default `true`), `lang` (default `es`).
- Fetches `getSiteSettings()`, `getMenu("primary")`, `getMenu("footer")`, `getMenu("social")`, and the Legal Wire snapshot in parallel.
- Renders skip link, collapsible sidebar (desktop `localStorage` key `jd:sidebar-collapsed`; thin icon rail at ≤1024px), mobile drawer with `inert`/focus trap/Escape, theme switcher, `LiveSearch` across the seven content collections, admin link when `Astro.locals.user` exists, one `<main id="main-content">`, Legal Wire ticker, footer menu, footer `WidgetArea`, and optional social menu.
- Navigation destinations and labels come from EmDash menus, not hardcoded arrays. `src/utils/nav.ts` supplies local inline SVG icon mapping (`navIconFor`) and active-path detection (`isActivePath`); add a rule there for new nav destinations.
- Legaton passes `footerMenu={false}`. The private Daily Brief routes do not use `Base` and therefore do not render the public shell/ticker.
- Legal Wire ticker is fixed full-width at the bottom by default (`LEGAL_WIRE_TICKER_POSITION=bottom`), with matching shell padding measured by `ResizeObserver`; `top` is an explicit normal-flow override.
- Global interactions include ⌘K/Ctrl+K focus for the topbar search, keyboard-operable sidebar/drawer/theme controls, and reduced-motion handling.

### Components and guardrails

- Shared `jd-*` CSS classes, local inline SVG icons through `Icon.astro`, `EmptyState` for empty/no-result states, `FilterBar` for GET filters, and reusable UI primitives under `src/components/ui/`.
- Every route has one `<main>` and one primary `<h1>`, correct `lang`, skip link, visible focus, accessible names, keyboard controls, reduced-motion support, and 320px-safe layout.
- Charts and data visuals need text equivalents and must not convey meaning by color alone.
- No Tailwind CDN, runtime font stylesheets, Material Symbols, Stitch demo scripts, remote hotlinked assets, or placeholder `href="#"` links.
- No invented legal/privacy/team/impact claims or simulated live values. Use owner-approved CMS content or explicit empty/owner-blocked states.
- `design/IMPLEMENTATION.md` defines the 21-template implementation contract; `design/agent/VERIFICATION.md` defines the accessibility, contrast, responsive, data-integrity, and honesty verification checklist.

## 7. Feature architecture

### 7.1 Daily Brief (private)

**Generation and storage**

- Source documents: `daily-brief/data-YYYY-MM-DD.json`. Sections: `cyber`, `reg`, `ai`, `models`, `tips`, `latam`, `colombia` (7 carousels).
- Generator: `python3 daily-brief/build.py daily-brief/data-YYYY-MM-DD.json YYYY-MM-DD daily-brief/archive --idioma es|en`.
- `daily-brief/template.html` is never rewritten by the build. `build.py` validates language, section limits (max 5 items), titles (≤70 chars), body paragraphs (1–2, ≤400 chars), tags (3–5), dates, unique URLs, and `where` for model items, then writes self-contained HTML and Markdown artifacts to `daily-brief/archive/`.
- Publication requires committing the JSON and generated archive files, then rebuilding/redeploying: both HTML artifacts (`src/lib/daily-brief-artifacts.ts`) and source JSON (`src/lib/daily-brief-source.server.ts`) are bundled at build time with `import.meta.glob`. The production runtime does not read these files from the repository filesystem.

**Access control and responses**

- Allowlist: `src/lib/daily-brief-access.ts` checks stable EmDash user IDs for three developer accounts (`canViewDailyBrief`). To view, a user logs in at `/_emdash/admin` and opens `/daily-brief`.
- Anonymous visitors, authenticated non-allowlisted users, invalid dates, and missing dates receive the same plain `404 Not Found` response.
- Private HTML responses use `Cache-Control: private, no-store, max-age=0`, `X-Robots-Tag: noindex, nofollow, noarchive`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and a strict CSP. Private JSON responses reuse the same private/no-store/noindex headers.
- Daily Brief routes are not linked from navigation, search, menus, or sitemap. New archive HTML/JSON requires a rebuild/redeploy.

**Typed source and projections**

- `dailyBriefSource` (`src/lib/daily-brief-source.server.ts` wrapping `createDailyBriefSource` in `src/lib/daily-brief-source.ts`) exposes `listDates`, `getTicker`, and `getFeed`.
- Every call returns `{ status: "ok", data }`, `{ status: "denied" }`, or `{ status: "not_found" }`. Consumers handle all three states.
- `audience: "private"` requires an allowlisted `user`; private feed items include `body`, `tags`, `where`, and `visibility`.
- `audience: "public"` returns headline metadata only: `id`, `briefDate`, `section`, `title`, `date`, `source`, `url`, `language`, and explicit `publicSummary` when authored. It never returns full `body`, `tags`, or `where`. Items are public by default unless `visibility: "private"`; public date lookups return `not_found` when no public items exist.
- `limit` is a positive integer capped at 100 (ticker default 10, feed default 50); `date` and `section` are optional filters.
- `npm run test:daily-brief` covers projections, access denial, dates, sorting, limits, URL safety, and every real Daily Brief JSON document.

**Legal Wire selection checkboxes**

- The generated private `/daily-brief` artifact includes one checkbox per item. All items are checked by default; explicit `visibility: "private"` items are unchecked and disabled.
- Checkbox toggles call the private `/api/daily-brief/flags` endpoints and store overrides in `data/legal-wire-flags.json` (`{ "YYYY-MM-DD": { "<itemId>": true|false } }`). Missing/corrupt files fall back to default-all; writes use atomic temp-file rename and in-process serialization.
- The Legal Wire reader applies stored `false` overrides on refresh; re-checking restores the item.

### 7.2 Legal Wire (public)

**Surface**

- `LegalWireTicker` in `Base.astro` (bottom fixed by default or top override).
- SSR feed page at `/legal-wire` (`LegalWireFeed.astro`).
- Public snapshot API at `GET /api/legal-wire`.
- No EmDash collection, schema, seed, menu, subscriber authentication, or subscription gating is added. Legal Wire is public-only; there are no WebSockets or SSE.

**Source and normalization**

- **Default source:** approved public items from the Daily Brief source (`dailyBriefSource.getFeed({ audience: "public", limit: 100 })`). Daily Brief item `date` maps to `publishedAt` at UTC midnight; `publicSummary` maps to `summary` when present. Full `body`, `tags`, and `where` never reach Legal Wire.
- **Optional override:** when `LEGAL_WIRE_SCANNER_URL` is a valid `http(s)` URL, the runtime uses the external scanner adapter (`src/lib/legal-wire/adapter.ts` + `normalize.ts`) with a 5-second timeout and optional Bearer token. The scanner response is a JSON array or `{ items: [...] }` with normalized fields (`id`, `title`, `url`, `publishedAt`, `source`, optional `summary`). This is an adapter boundary, not a completed external contract; the owner-supplied scanner details remain documented as missing in `docs/legal-wire.md`.
- Public item whitelist: `id`, `title`, `url`, `publishedAt`, `source`, optional `summary`. Required fields must be valid; URLs must be credential-free `http(s)`; `publishedAt` normalized to ISO-8601 UTC; `summary` plain text (markup stripped, capped at 1000 chars); duplicate IDs resolve newest-first; max 100 items.

**Cache, polling, and freshness**

- `createLegalWireService()` keeps the normalized snapshot in process memory (no DB/external cache). Cache TTL equals `LEGAL_WIRE_REFRESH_INTERVAL_MS` from the last read attempt; concurrent requests coalesce onto one in-flight read.
- Successful reads update items and `lastSuccessfulAt`; failures keep the last good items and timestamp, set `lastAttemptFailed: true`, and wait for the next refresh interval. A cold failure leaves `items: []`, `lastSuccessfulAt: null`. Daily Brief absence/all-excluded is a successful empty snapshot with `lastAttemptFailed: false`.
- Daily Brief freshness uses the source `generatedAt` when present, otherwise the brief date at UTC midnight. It is never labeled Live just because cached data exists.
- Status precedence: `Offline` (no successful snapshot) → `Delayed` (age > freshness threshold) → `Reconnecting` (fresh data but latest refresh/poll failed) → `Live` (fresh and latest attempt succeeded).
- Browser polling calls only `/api/legal-wire` on the configured interval, shared per page so ticker and feed do not double-poll. The API always returns HTTP `200`; outages produce an offline snapshot rather than raw errors.

**UI behavior**

- Ticker: one-line terminal marquee of latest headlines (up to preview count), status badge, pause/play toggle, link to `/legal-wire`; every headline links to `/legal-wire`, never directly to external sources. Duplicate marquee copy is `aria-hidden`, `inert`, and non-focusable. Reduced motion disables marquee/pulse/blinking. Manual pause persists across polls.
- `/legal-wire` feed: SSR initial snapshot; preview of `previewCount` items, inline newsletter CTA, then remaining items. Relative freshness labels use `publishedAt`, with exact UTC timestamp in `title`. Reduced motion produces static readable content.
- Newsletter wall: after a scroll threshold (280–560px scaled by viewport; ~360px on an 800px viewport), a native `<dialog>` opens once per session (`sessionStorage` key `jd:legal-wire-wall-dismissed`) with focus management, Escape/backdrop/Continue reading dismissal, and scroll lock. It uses the shared signup form connected only to `POST /api/newsletter`.
- No `SubscriberAvatarStack`, subscriber counts, or unverified social proof is rendered.

**Configuration defaults**

| Variable | Default | Behavior |
|---|---|---|
| `LEGAL_WIRE_TICKER_POSITION` | `bottom` | `top` or `bottom`; invalid values fall back to `bottom`. |
| `LEGAL_WIRE_PREVIEW_COUNT` | `5` | Positive integer; invalid falls back to `5`. |
| `LEGAL_WIRE_REFRESH_INTERVAL_MS` | `60000` | Positive integer; invalid falls back to `60000`; clamped to minimum `15000`. |
| `LEGAL_WIRE_FRESHNESS_THRESHOLD_MS` | `180000` | Positive integer; invalid falls back to `180000`. |
| `LEGAL_WIRE_SCANNER_URL` | unset | Server-only optional scanner override; never emitted to HTML/JSON/logs/client bundles. |
| `LEGAL_WIRE_SCANNER_TOKEN` | unset | Server-only optional Bearer token for scanner override; never emitted. |
| `LEGAL_WIRE_NEWSLETTER_URL` | unset | Optional public signup URL; alias `NEWSLETTER_SIGNUP_URL`; credential-free `http(s)` only; `LEGAL_WIRE_NEWSLETTER_URL` wins. |

`toPublicLegalWireConfig()` strips server-only fields before values reach components.

### 7.3 Newsletter signup → Acumbamail

- Public signup form (`src/components/newsletter/NewsletterSignupForm.astro`) appears inline on `/legal-wire` and in the scroll-triggered dialog. It posts only to same-origin `POST /api/newsletter`; the browser never calls Acumbamail.
- No local subscriber database, EmDash collection/schema/seed change, or campaign creation/sending exists. Acumbamail owns the `JurisDATA Newsletter` list (default list ID `1724702`, Spanish, default sender `hablemos@jurisdata.me`, Acumbamail-hosted confirmation page) and sends double opt-in confirmation.
- Server handler (`src/lib/newsletter/api.ts`) calls Acumbamail `addSubscriber` with `double_optin=1`, `update_subscriber=1`, `list_id`, `merge_fields[email]`, and `response_type=json`.
- Request modes: JSON (`{ email, consent, company_website }`) for client JS, or native `application/x-www-form-urlencoded` form fallback returning a small static HTML success/error page. Request body cap is 4096 bytes. Email is trimmed and structurally validated (max 254 chars; dot-atom local part); consent must be explicit JSON `true` or form `consent=yes`.
- Guards: POST-only; same-origin `Origin` check when present; accepted content types only; hidden honeypot `company_website` (silently accepted without upstream call); in-memory rate limit 5 requests / 10 minutes per client IP (`X-Real-IP` first, then first `X-Forwarded-For` hop) and 200 / 10 minutes globally, with bounded LRU key storage (default 5000); 8-second upstream timeout.
- Responses: `200 accepted` on Acumbamail `200`/`201` or honeypot; `400` invalid email/consent/input/JSON/body; `403` forbidden; `405` method not allowed; `413` payload too large; `415` unsupported media type; `429` rate limited (with `Retry-After`); `503` missing/invalid config, upstream `401`/`5xx`, timeout, or network failure.
- Responses and logs never include the auth token, subscriber email, or raw upstream body. Upstream bodies are canceled on every branch.
- Server env: `ACUMBAMAIL_AUTH_TOKEN` (required, secret), `ACUMBAMAIL_LIST_ID` (default `1724702`, digits only), `ACUMBAMAIL_API_BASE_URL` (default `https://acumbamail.com/api/1/`, credential-free `http(s)`, no query/fragment). Missing/invalid config fails closed with generic `503`. Never prefix these with `PUBLIC_`.
- Form UX: visible email label, unchecked-by-default required consent naming JurisDATA Newsletter with `/privacy` and `/terms` links, double opt-in helper note, loading/success/error status announcements, hidden honeypot, `<noscript>` notice, keyboard-accessible focus/error handling.
- Current operational state: real-signup verification needs an owner-approved test subscriber after `ACUMBAMAIL_AUTH_TOKEN` is configured in the server env; no test subscriber was added by the code.

## 8. Persistence and configuration

| Data | Location | Notes |
|---|---|---|
| CMS database | `./data/data.db`; production `/app/data/data.db` on Docker volume `jurisdata_emdash_data`; host volume `/var/lib/docker/volumes/jurisdata_emdash_data/_data` | SQLite. Live content is authoritative. Back up with `VACUUM INTO` and verify `PRAGMA integrity_check`. |
| Media uploads | `./uploads`; production host `/opt/jurisdata/emdash/uploads`, mounted at `/app/uploads` | Public URL base `/_emdash/api/media/file`. Preserve across source sync/deploy. No remote hotlinked assets. |
| Daily Brief Legal Wire flags | `<cwd>/data/legal-wire-flags.json`; production `/app/data/legal-wire-flags.json` | Small JSON overrides file on persistent data volume; no DB/schema change. |
| Legal Wire snapshot | Process memory in the Astro server | Resets on restart; no database or external cache. |
| Newsletter subscribers | Acumbamail (external) | No local subscriber database. |
| Daily Brief HTML/JSON artifacts | `daily-brief/archive/*.html`, `daily-brief/data-*.json` | Bundled into the app at build time via `import.meta.glob`; rebuild/redeploy after edits. |
| Production environment | `/opt/jurisdata/.env`; container environment | Server-side secrets and configuration; excluded from deploy backups and never committed. |

All runtime configuration is read on the server at request time (`process.env`). Only explicitly public configuration is passed to Astro components. The documented WordPress migration script has its own `WORDPRESS_DB_*`/`WORDPRESS_TABLE_PREFIX` inputs; it is migration tooling, not part of the public runtime.

## 9. Security, privacy, and access boundaries

- **Authorization is server-side.** EmDash authentication (`Astro.locals.user`) controls admin links and private access. Theme, language, and visual public/private classification never grant access.
- **Private Daily Brief:** three-user allowlist in `src/lib/daily-brief-access.ts`; same plain `404 Not Found` for unauthorized/unknown requests; private/no-store/noindex headers; strict CSP; no navigation/search exposure.
- **Public Legal Wire only:** Daily Brief public projection whitelists headline metadata and never exposes `body`, `tags`, or `where`; optional `publicSummary` is explicit. Scanner URL/token and raw source payloads stay server-side.
- **Newsletter:** server-side Acumbamail call with double opt-in; same-origin/content-type/size/rate/honeypot validation; secrets/emails/upstream bodies never logged or returned; config fails closed.
- **Rendering safety:** use EmDash PortableText and `sanitizeHref` for CMS URLs; HTML output escapes untrusted values; no `href="#"`; use local/EmDash media with usage rights.
- **Deployment safety:** GitHub Actions uses GitHub-hosted runners only; deploy credentials live in the `production` environment; Tailscale ACL limits `tag:github-actions` to SSH; non-root `jurisdata-deploy` can only invoke the root-owned wrapper; the wrapper accepts only the current public `main` SHA. Deploy backups exclude `.env*`.
- **Production scope:** deployment scripts preserve `uploads/`, the SQLite data volume, and `.env*`; they never run `emdash seed`, schema migrations, content imports, or writes to nginx, DNS, WordPress, MariaDB, or secrets. Production schema/content writes remain an owner-approved manual process with backup and disposable-copy rehearsal.
- **Secrets hygiene:** no secrets, tokens, cookies, private keys, or signed URLs in source, diffs, docs, logs, or client bundles. Never prefix server secrets with `PUBLIC_`.

## 10. CI/CD and production deployment

### 10.1 GitHub Actions (`ci-hetz1.yml`)

| Job | Trigger | Behavior |
|---|---|---|
| `verify` | `pull_request`, `push` to `main`, `workflow_dispatch` | GitHub-hosted `ubuntu-latest`; Node `22.23.4`; `npm ci`, website standards, `npm test`, `npm run build`, new type errors; 15-minute timeout. |
| `linked-issue` | `pull_request` only | Requires the PR to have a closing issue reference (`Closes/Fixes/Resolves #N`) via `closingIssuesReferences`; fails otherwise. |
| `deploy` | `push` to `main` or `workflow_dispatch` on `main`; requires `verify` | GitHub-hosted runner under `production` environment; connects Tailscale with OAuth client/tag `tag:github-actions`; SSHes as `jurisdata-deploy` to run `sudo -n /usr/local/sbin/jurisdata-deploy <sha>`. |

- Concurrency serializes runs per ref; pull-request runs cancel superseded runs; in-progress deployments are not canceled.
- Third-party actions are pinned to full commit SHAs. The workflow never uses a self-hosted runner.
- The production environment must restrict deployment branches to `main` and store `TAILSCALE_OAUTH_CLIENT_ID`, `TAILSCALE_OAUTH_CLIENT_SECRET`, `HETZ1_SSH_PRIVATE_KEY`, and `HETZ1_SSH_KNOWN_HOSTS`; optional `HETZ1_TAILSCALE_HOST` defaults to `hetz1`. Repo-level Actions secrets stay empty.

### 10.2 Deploy wrapper and script

1. `/usr/local/sbin/jurisdata-deploy` (`scripts/hetz1-deploy-remote.sh`) validates a 40-hex commit, fetches public `origin/main` over HTTPS, refuses unless the requested SHA is the current tip, and runs that commit's `scripts/deploy-hetz1.sh`.
2. `deploy-hetz1.sh` validates the checkout and commit, exports the exact commit with `git archive`, acquires `/var/lock/jurisdata-ci-deploy.lock`, and computes a runtime digest over `Dockerfile`, manifests/config (`package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `emdash-env.d.ts`), `seed/`, `src/`, and `daily-brief/`.
3. If the container is healthy and runtime inputs are unchanged, it runs **source-only** mode: syncs source/docs/scripts without rebuild/restart (requires 256 MB free).
4. Otherwise it runs **full** deploy: prunes Docker build cache, requires ≥4608 MB free, backs up source+uploads (excluding `.env*`), tags the old image `jurisdata-emdash:pre-ci-deploy-<timestamp>`, takes a consistent SQLite `VACUUM INTO` snapshot with `PRAGMA integrity_check` and collection counts, stops only `emdash`, copies the raw data volume, builds `jurisdata-emdash:latest`, and starts `docker compose up -d --no-build emdash`.
5. Rsync preserves `uploads/`, `data/`, `.env`, `.env.*`, and excludes `.git/`, `node_modules/`, `dist/`, `.astro/`, `.emdash/`, and SQLite files; ownership is set to `501:50` excluding uploads and env files.
6. Post-deploy smoke checks verify internal `/`, `/posts`, `/marketplace`, `/monitoring`, `/skills`, `/cine`, `/guides`, `/faq`, `/about`, `/transparency`, `/terms`, `/privacy`, `/legaton`, `/fun`, `/api-docs`, `/legal-wire`, `/api/legal-wire`, `/skills/compliance`; anonymous `/daily-brief`, dated brief, and `/api/daily-brief/flags` return 404; `/_emdash/admin` returns 302; `/api/legal-wire` returns the expected shape; SQLite integrity is `ok`; public key routes/daily-brief privacy checks match.
7. Failures after cutover automatically restore source and the previous image/container (SQLite volume is not auto-restored by a code deploy; the snapshot remains for manual recovery). The script keeps the newest 3 `pre-ci-deploy-*` backups and never touches non-CI backups or other projects' resources.
8. The script never seeds, migrates, imports content, or writes CMS data/schema.

### 10.3 Production topology and documented live state

- `main` is the single deploy branch; production source `/opt/jurisdata/emdash` mirrors `main` (preserving `uploads/` and the data volume). Work on short-lived branches and merge into `main` before deploying; do not maintain separate production overlays.
- Host: Hetz1, root scope `/opt/jurisdata`. Compose service `emdash`, container `jurisdata-emdash-1`, port `4321`, image `jurisdata-emdash:latest`. Public traffic reaches `https://jurisdata.me` through nginx. nginx, WordPress, MariaDB, DNS, and secrets are out of scope for site changes.
- Data volume: `/var/lib/docker/volumes/jurisdata_emdash_data/_data` → `/app/data`. Uploads: `/opt/jurisdata/emdash/uploads` → `/app/uploads`. Env: `/opt/jurisdata/.env`.
- Disk is tight; avoid repeated full builds and clean staging artifacts. Never run `docker compose down` (it would affect other services); use only `stop emdash` / `up -d emdash`.

**Documented production snapshot (Dec 2026; verify with commands before relying on counts):**

| Item | Documented state |
|---|---|
| Content counts | `ec_posts=243`, `ec_pages=42` (37 existing + 5 demo pages), `ec_products=35`, `ec_skills=8`, `ec_news=5`, `ec_cinema_reviews=4`, `ec_faqs=6` |
| Uploads | 355 files (seed content has no media refs; one owner upload preceded the source sync) |
| Configured locale | `en` (seed `defaultLocale` is `es`) |
| Taxonomies | Live definitions: `category`, `tag`, `product_cat`, `product_tag`, `sector`, `skill_category`; `skill_category` 9 terms, `sector` 6 terms; products use legacy `product_cat` (9 terms); `product_category` has 0 terms so fallback is active |
| Settings/menus/widgets | Approved site title/tagline/date/timezone (`America/Bogota`); primary and footer menus `en` with 8 design items each; 6 widgets across sidebar/footer |
| Content authority | Real posts/products preserved; demo posts/products were not imported; live content is authoritative |

## 11. Verification baseline and known constraints

### Commands

- `npm test` → Node test runner over `tests/*.test.mjs` and `scripts/daily-brief-source.test.mjs` (Legal Wire normalization/config/feed/status/service/adapter/secret isolation, Daily Brief source/flags, and Acumbamail newsletter flows).
- `npm run test:daily-brief` → Daily Brief source tests with `--experimental-strip-types`.
- `npm run build` → must pass.
- `npm run typecheck` → **not green by design baseline**: documented baseline is **60 errors, 0 warnings, 5 hints** (`scripts/wp-to-emdash.js` 41, `src/utils/html-to-portable-text.ts` 19). Do not claim a green typecheck; compare touched files against the documented baseline and avoid unrelated migration rewrites.
- `git diff --check` → must pass.
- Manual/route checks: all routes 200 with real content; empty states when collections are empty; invalid slugs/drafts 404; missing optional media safe; search/filter GET state survives reload/share; one `<main>`/`<h1>`; keyboard/focus/reduced motion/light-dark contrast; 320px no horizontal overflow; CMS edits/menus/settings/SEO hooks work; private Daily Brief anonymous 404; public Legal Wire API shape and no secret leakage.
- Deploy verification is automated by the deploy script smoke checks above, plus checking logs for new errors/locale warnings and DB integrity/counts.

### Known constraints and landmines

- **Typecheck baseline is legacy debt.** `npm run build` passes, but `typecheck` is not green; report exact comparison, do not claim green.
- **Blank product titles in production.** Home and marketplace filter `product.title?.trim()`; `/products/[slug]` returns 404 for missing/blank-title products. Do not delete live rows casually or seed around them.
- **Legacy product categories.** Live uses `product_cat`; design taxonomy `product_category` is empty. Seeding `product_category` terms without migrating assignments breaks the fallback categories/filters.
- **Locale mismatch.** Seed is `es`; production is `en`. Raw seed against production creates wrong-locale taxonomy/content rows and warnings. Use filtered `en` seeds for live imports.
- **Existing content is authoritative.** Do not overwrite 243 real posts or 35 products with demo seed entries.
- **Daily Brief/build-time coupling.** New/changed `daily-brief/data-*.json` or archive HTML needs a rebuild/redeploy because production ships only the built image, not repository files. Private access stays allowlist-only.
- **Legal Wire freshness.** Daily Brief is not real-time; status becomes Delayed using source `generatedAt`/brief date, not cache refresh time. The external scanner contract is an optional adapter boundary with owner-supplied details still missing.
- **Newsletter live verification.** Acumbamail account/list settings (legal footer, confirmation page, sender `hablemos@jurisdata.me`) and a real double opt-in test require owner action; no test subscriber/campaign was added by code.
- **Owner-blocked integrations.** Legaton chat/sessions/document generation, Marketplace checkout/download, live telemetry/audit metrics, global leaderboard, and subscriber-gated Legal Wire do not exist. Keep honest empty/owner-blocked states; do not simulate them.
- **Verification environment.** Public curl/DOM checks are reliable. If headless Chromium screenshots stall (`renderer stopped drawing`), verify rendered HTML/DOM metrics (`scrollWidth === innerWidth` at 320px, image URLs HTTP 200/webp, interactions) instead of claiming visual proof.
- **Issue-first workflow.** Check for an existing issue; otherwise create one with `.github/ISSUE_TEMPLATE/implementation-task.md`. New issues enter the Website project Backlog; project automation moves them to In progress when a PR links them, or update Status manually when work starts earlier unless the owner directs otherwise. Implementation may start once the issue exists, but do not open/request a PR until the owner reviews and approves the issue. Every PR must link the approved issue with `Closes #N`; CI enforces it.

## 12. Open decisions and gaps

This section records only gaps and owner decisions already documented in the sources. It adds no new architecture. When an item becomes planned work, create or link an implementation issue and keep the detailed contract in the linked source document.

| Area | Missing definition or open decision | Documented source | Next step |
|---|---|---|---|
| Legal Wire external scanner (optional) | Endpoint URL/path/method, auth header/secret name, response schema/sample, and rate limits are undefined. The default Daily Brief source works without it. | [docs/legal-wire.md](legal-wire.md) §Missing inputs to request from owner | Owner supplies details only if the scanner override is desired. |
| Acumbamail verification and list settings | Configure `ACUMBAMAIL_AUTH_TOKEN`; verify real signup/double opt-in with an owner-approved test subscriber and remove it; complete the list legal footer (company, address, phone) if required before sending campaigns, review the confirmation page footer/privacy/branding, and confirm sender `hablemos@jurisdata.me`. | [docs/newsletter-acumbamail.md](newsletter-acumbamail.md), [docs/legal-wire.md](legal-wire.md) §Missing inputs to request from owner | Owner approval, Acumbamail account settings, and server env; then verify signup. |
| Legal Wire social proof and gating | Verified subscriber images/counts/usage permissions are unavailable, so `SubscriberAvatarStack` is omitted. No reader authentication or subscription gating exists; Legal Wire stays public-only. If gating is added later, enforce it server-side with a real reader/subscriber authentication system. | [docs/legal-wire.md](legal-wire.md) §Access gating seam (future), §Missing inputs to request from owner | Owner decision on future gating or social proof; keep both omitted until real data exists. |
| Daily Brief public selection | Daily Brief items are public in Legal Wire by default. Any current headline that should not be public must be unchecked in `/daily-brief` or marked `visibility: "private"` in its JSON. | [docs/legal-wire.md](legal-wire.md) §Missing inputs to request from owner | Owner or editor reviews current headlines and changes flags or JSON as needed. |
| Legaton backend | Real agent/chat/sessions/templates/document generation and stored sessions need a separately approved backend integration. Unavailable behavior is owner-blocked. | [design/agent/ROUTE-MATRIX.md](../design/agent/ROUTE-MATRIX.md) row 2, [design/agent/VERIFICATION.md](../design/agent/VERIFICATION.md) §6 | Owner approves integration scope before backend work. |
| Marketplace checkout/download | “ACQUIRE PROTOCOL” needs a real checkout/download route or an explicit owner-blocked state. | [design/agent/ROUTE-MATRIX.md](../design/agent/ROUTE-MATRIX.md) row 13 | Owner decides the acquisition mechanism; otherwise keep the owner-blocked state. |
| Support and legal page actions | FAQ “Contact Human Counsel” and “Visit Help Center” need real owner-supplied destinations; support chat is owner-blocked. Terms “Download PDF” needs a real file/endpoint; legal copy and effective date need owner approval. | [design/agent/ROUTE-MATRIX.md](../design/agent/ROUTE-MATRIX.md) rows 14-15, [design/agent/VERIFICATION.md](../design/agent/VERIFICATION.md) §6 | Owner supplies destinations/files and approves legal copy. |
| API documentation contract | `/api-docs` endpoints, auth, rate limits, and errors must match the real API or be clearly marked as proposed pending owner confirmation. | [design/agent/ROUTE-MATRIX.md](../design/agent/ROUTE-MATRIX.md) row 20 | Owner confirms the real API contract or approves proposed labels. |
| Owner-approved data and content visuals | Home charts need real/approved data; Privacy Health and Transparency audits/energy/bias/node locations need real approved data; About needs final visual approval and approved history/team/impact copy (the Stitch draft is not final). | [design/agent/ROUTE-MATRIX.md](../design/agent/ROUTE-MATRIX.md) rows 1, 16-17, 21, [design/agent/VERIFICATION.md](../design/agent/VERIFICATION.md) §6 | Owner supplies approved data/copy and visual approval; hide or mark unavailable values otherwise. |
| Media assets | Seed content has no media references and no design media was uploaded; use local or EmDash-managed media with usage rights, never hotlink demo/poster assets. | [Skills/jurisdata-web/references/production.md](../Skills/jurisdata-web/references/production.md), [design/agent/ROUTE-MATRIX.md](../design/agent/ROUTE-MATRIX.md) row 10, [design/agent/VERIFICATION.md](../design/agent/VERIFICATION.md) §6 | Owner supplies/approves media files; upload via EmDash before referencing them. |
| Production data cleanup and migration | 22 of 35 live products had blank title/content at last check; live products use legacy `product_cat` while `product_category` has 0 terms. Do not seed around or delete rows casually; taxonomy migration must include product assignments. | [Skills/jurisdata-web/references/production.md](../Skills/jurisdata-web/references/production.md) | Owner decides cleanup/migration scope; production writes need approval, backup, and disposable-copy rehearsal. |
| Legacy typecheck debt | `npm run typecheck` baseline is 60 errors (41 in `scripts/wp-to-emdash.js`, 19 in `src/utils/html-to-portable-text.ts`); cleanup ownership is not defined and new errors are not allowed. | [Skills/jurisdata-web/references/production.md](../Skills/jurisdata-web/references/production.md), [AGENTS.md](../AGENTS.md) | Compare touched files to baseline; schedule cleanup separately if needed. |

## 13. Canonical references

| Topic | Authoritative document |
|---|---|
| Design implementation contract, source order, 21-template scope, definition of done | [`design/IMPLEMENTATION.md`](../design/IMPLEMENTATION.md) |
| Route matrix and route-specific acceptance targets | [`design/agent/ROUTE-MATRIX.md`](../design/agent/ROUTE-MATRIX.md) |
| Additive content model and schema-evolution runbook | [`design/agent/CONTENT-MODEL.md`](../design/agent/CONTENT-MODEL.md) |
| Planned sitemap and shell/navigation rules | [`design/SITE-STRUCTURE.md`](../design/SITE-STRUCTURE.md) |
| Brand palette, typography, modes, token handoff | [`design/brand/DESIGN.md`](../design/brand/DESIGN.md), [`design/brand/tokens.json`](../design/brand/tokens.json), [`design/brand/theme.css`](../design/brand/theme.css) |
| Accessibility, contrast, honesty, and delivery evidence checklist | [`design/agent/VERIFICATION.md`](../design/agent/VERIFICATION.md) |
| Website standards, change workflow, enforced rules | [`Skills/jurisdata-web/SKILL.md`](../Skills/jurisdata-web/SKILL.md) |
| Production state, runbook, live-data landmines | [`Skills/jurisdata-web/references/production.md`](../Skills/jurisdata-web/references/production.md) |
| Repository agent rules and issue/PR workflow | [`AGENTS.md`](../AGENTS.md) |
| PR review and repository PR gates | [`Skills/judge/SKILL.md`](../Skills/judge/SKILL.md), [`Skills/revision-pr-jurisdata/SKILL.md`](../Skills/revision-pr-jurisdata/SKILL.md) |
| Legal Wire architecture and configuration | [`docs/legal-wire.md`](legal-wire.md) |
| Acumbamail newsletter contract and verification | [`docs/newsletter-acumbamail.md`](newsletter-acumbamail.md) |
| Hetz1 CI/CD security model and runbook | [`docs/ci-deploy.md`](ci-deploy.md) |
| Daily Brief generation, access, and source API | [`daily-brief/README.md`](../daily-brief/README.md), [`Skills/resumen-diario-noticias/SKILL.md`](../Skills/resumen-diario-noticias/SKILL.md) |
| Per-page visual references and design notes | [`design/pages/`](../design/pages/), [`design/miro/images/`](../design/miro/images/) |
