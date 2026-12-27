---
name: jurisdata-web
description: Operate, extend, redesign, debug, and deploy the JurisDATA website (Astro 7 + EmDash 1.8 on hetz1). Use for any change to routes, pages, components, theme, EmDash collections/blocks/taxonomies/menus, content/seeds, navigation, media, search, or production deployment, and for understanding the current live site state and known data/ops traps.
---

# JurisDATA website engineering skill

This is the working playbook for changing the JurisDATA site without breaking the live site, its CMS editing, its daily brief, or its real content. It complements the design handoff — it does **not** replace it.

## 1. Read first (in this order)

1. `design/IMPLEMENTATION.md` — binding implementation contract, authority order, scope, delivery rules.
2. `design/agent/ROUTE-MATRIX.md` — canonical URLs, page files, data sources, acceptance targets.
3. `design/SITE-STRUCTURE.md` — sitemap, global shell/navigation/footer rules.
4. `design/brand/DESIGN.md`, `design/brand/tokens.json`, `design/brand/theme.css` — final brand palette, fonts, modes, contrast corrections.
5. `design/agent/CONTENT-MODEL.md` — additive EmDash schema, seed rules, migration guardrails.
6. `design/agent/VERIFICATION.md` — required verification and accessibility/contrast checklist.
7. For the specific page being changed: `design/pages/<slug>/DESIGN.md` and its linked PNG in `design/miro/images/`; use `index.html` / `styles.css` there only as secondary structure references.
8. `Skills/resumen-diario-noticias/SKILL.md` and `daily-brief/README.md` before touching the private daily brief.

**Source-of-truth order:** final Miro PNGs + fix comments → final brand rules (`design/brand/DESIGN.md`) → `IMPLEMENTATION.md` and route/content matrices → Stitch HTML/CSS. Mockup PNGs contain placeholder branding, old copy, fake metrics, and inconsistent nav shells; never copy those. Do not use `seed/wayback-import.json` as live content. `DEPLOYMENT.md` mainly documents the original VPS/WordPress/EmDash baseline (including DNS/certbot steps); it is not a license to touch nginx, DNS, WordPress, MariaDB, or secrets.

## 2. System architecture

- **Framework:** Astro `7.5.2`, `output: "server"`, `@astrojs/node` standalone adapter, SSR only (no static route generation). EmDash `1.8.0` CMS with local SQLite (`file:./data/data.db`) and local media (`./uploads`, URL base `/_emdash/api/media/file`). `@emdash-cms/plugin-audit-log` is enabled.
- **Fonts:** Astro build-time Google font provider in `astro.config.mjs`: Poppins (`--font-body`), Josefin Sans (`--font-heading`), JetBrains Mono (`--font-mono`). `Base.astro` loads them with `<Font>`; never add runtime font stylesheets or font icons.
- **Rendering:** `src/pages/**/*.astro` are server-rendered EmDash query consumers. Client JS is limited to shell interactions (theme, sidebar/drawer, Legal Wire ticker, Snake, accordions/tabs/charts). No browser-side content fetching for page data.
- **Production Docker runtime:** `node:22-slim`, image built from `Dockerfile`; runtime image ships only `dist/`, `node_modules/`, `package.json`, `seed/`, `.emdash/`. The source directory is **not** mounted into the container. `uploads/` and the SQLite volume are mounted.
- **Production compose:** `/opt/jurisdata/docker-compose.yml`, service `emdash` (container `jurisdata-emdash-1`, port `4321`), default image name `jurisdata-emdash` (tag `latest`), alongside nginx/WordPress/MariaDB containers that are out of scope. Frontend is served publicly at `https://jurisdata.me` through nginx. DB volume is `/var/lib/docker/volumes/jurisdata_emdash_data/_data`; uploads are `/opt/jurisdata/emdash/uploads`; env is `/opt/jurisdata/.env`.

### Source map

| Area | Files |
|---|---|
| Global shell | `src/layouts/Base.astro`, `src/styles/tokens.css`, `src/styles/theme.css` |
| UI primitives | `src/components/ui/*.astro` (`Card`, `Button`, `Chip`, `Cta`, `EmptyState`, `FilterBar`, `Icon`, `Prose`, `Accordion`, `Tabs`, `TocNav`, `RiskMeter`, charts/tables/fields…) |
| Page layout blocks | `src/components/blocks/*`, `src/components/blocks/registry.ts`, `PageBlocks.astro` |
| Routes | `src/pages/**` (see route table below) |
| Section registry / gating | `src/config/sections.ts` (`SECTIONS` enabled flags + path prefixes, search collection config, `HOME_MODULES`, `isSectionEnabled`, `isHomeModuleEnabled`, `isSectionEnabledPath`, `enabledSearchCollections`), `src/middleware.ts` (disabled-section paths rewrite to `/404`) |
| Content helpers/formatting | `src/utils/nav.ts`, `site-identity.ts`, `image.ts`, `backend.ts`, `reading-time.ts`, `html-to-portable-text.ts` |
| Schema/seed | `seed/seed.json` (authoritative fresh-DB seed + sample content), `emdash-env.d.ts` (generated — never hand-edit) |
| Design references | `design/` (Miro, Stitch, page docs, tokens, brand rules; not shipped) |
| Existing AI skills | `Skills/jurisdata-web/SKILL.md` (this playbook), `Skills/resumen-diario-noticias/SKILL.md` (private daily brief generation) |
| Daily brief code/assets | `daily-brief/`, `src/lib/daily-brief-access.ts`, `src/lib/daily-brief-artifacts.ts`, `src/pages/daily-brief/` (see §8) |

## 3. Content model and EmDash query patterns

Seed fields are snake_case in runtime `entry.data` (`featured_image`, `risk_level`, `movie_title`, `release_year`, `guide_category`, `privacy_score`, `ai_rights_index`, `skill_version`, `duration_minutes`, `protocol_version`, `sale_price`, `word_count`, `file_formats`, `preview_content`, etc.), while built-in dates are camelCase (`publishedAt`, `updatedAt`, `createdAt`). Query sorting uses DB column names: `orderBy: { published_at: "desc" }`, `orderBy: { updated_at: "desc" }`.

### Collections and routes

| Collection / taxonomy | Runtime fields | Routes (canonical; disabled sections return 404, see below) |
|---|---|---|
| `posts` + `category` (hierarchical), `tag` | `title`, `featured_image`, `content`, `excerpt`, `risk_level` (`low/medium/high/critical`); supports drafts/revisions/search/SEO; byline + terms | `/posts` (Blogs feed; `q`, `category`), `/posts/[slug]`, `/category`, `/category/[slug]`, `/tag/[slug]` |
| `pages` | `title`, `content`, `excerpt`, `template` (`default/home/legaton/terms/privacy/transparency/api_docs/about/guide`), `guide_category` (`skills/integrations/prompt-engineering/legal`), `layout` (blocks); supports drafts/revisions/search/SEO | Fixed pages (`/`, `/legaton`, `/terms`, `/privacy`, `/transparency`, `/api-docs`, `/about`) use fixed page entries; `/guides` uses `template="guide"` entries as anchored sections; `/pages/[slug]` is the generic page renderer |
| `products` | `title`, `featured_image`, `content`, `excerpt`, `price`, `sale_price`, `currency`, `protocol_version`, `jurisdiction`, `complexity`, `word_count`, `file_formats`, `popularity`, `preview_content`; supports drafts/revisions/search/SEO | `/marketplace` (`q`, `category`), `/products/[slug]` |
| `skills` + `skill_category` (hierarchical) | `title`, `excerpt`, `content`, `featured_image`, `skill_version`, `complexity`, `duration_minutes`, `availability` (`available/beta/awaiting_unlock`); supports drafts/revisions/search/SEO | `/skills` (category cards from taxonomy counts), `/skills/[slug]` (category detail + skills; detail panels stay on category page) |
| `news` + `sector` | `title`, `excerpt`, `featured_image`, `content`, `risk_level`; supports drafts/revisions/search/SEO | `/monitoring` (`q`, `sector`, `range=all|today|7d|30d`), `/monitoring/[slug]` |
| `cinema_reviews` | `title`, `movie_title` (required), `release_year`, `excerpt`, `featured_image`, `content`, `privacy_score`, `ai_rights_index`; supports drafts/revisions/search/SEO | `/cine`, `/cine/[slug]` |
| `faqs` | `question` (required), `answer` (required PortableText), `category` (`billing/technical/legal/security`, required); supports drafts/revisions/search | `/faq` (`q`, `category`) |

**Section visibility (cleanup PR #11):** `src/config/sections.ts` is the typed registry for code-owned visibility (`SECTIONS` with `enabled` flags, URL prefixes and optional `search` collection configs, plus `HOME_MODULES`). Content stays in EmDash; `src/middleware.ts` rewrites disabled-section paths to `/404`. Currently enabled: `posts`, `pages`, `faq`, `guides`, `about`, `terms`, `privacy`, `apiDocs`, `transparency`, `fun`, `legalWire`. Disabled: `legaton` (`/legaton`), `skills` (`/skills`), `monitoring` (`/monitoring`), `cine` (`/cine`), `marketplace` (`/marketplace`, `/products`), and `search` (`/search`, re-enable together with a CMS menu entry point). `search.astro` derives its collections, labels, description and page-template targets from enabled registry sections; disabled sections never appear in results or copy. Cross-links are conditional on the registry: the 404 search button (`search`), About Legaton/Skills buttons and cards, the api-docs Skills resource link, and the `pages/[slug]` sidebar search link. To re-enable a section, set `enabled: true` here and add its menu items in the CMS.

Site-wide routes: `/search` (`?q=` across enabled collections; 30-result cap; currently disabled by the registry), `/404`, `/rss.xml` (latest 20 posts), `/fun` (Snake), `/fun` localStorage-only scores, `/daily-brief` + `/daily-brief/[date]` (private; see §8), `/_emdash/admin` and EmDash APIs.

`pages.layout` block types (version 1; components in `src/components/blocks/` + registered in `registry.ts`): `hero` (eyebrow, heading, body, image, primary/secondary CTA label+URL), `rich_text`, `cta`, `metric_grid` (repeater label/value/note), `terminal_panel`, `chart` (`chart_type`: heatmap/radar/bar, items). Unknown types fall back to `MissingBlock`. Home renders hero blocks, then the code-owned Blogs module only when `isHomeModuleEnabled("blogs")` is true (mapped to `posts` in `HOME_MODULES`), then tail blocks. The final newsletter CTA is the CMS `pages.home` `cta` block (no code override). Without a `pages` entry `home`, it renders the fallback header using the site tagline. Seed `pages` entry `home` has hero copy, the Blogs section, and the newsletter CTA (`Recibe el brief legal para legal engineers` / `Suscribirme al boletín` → `mailto:hablemos@jurisdata.me?subject=Suscribirme%20al%20bolet%C3%ADn`); seed home excerpt/content and site tagline/meta no longer use skills/inteligencia/monitoreo wording. Spanish UI copy never uses an em dash; use commas or periods.

### EmDash API cheatsheet

```ts
import {
  getEmDashCollection, getEmDashEntry, getTaxonomyTerms, getTermsForEntries,
  getTerm, search, getSiteSettings, getSeoMeta, decodeSlug, sanitizeHref,
} from "emdash";
import { PortableText, Blocks } from "emdash/ui";
```

- `getEmDashEntry("collection", slug)` → `{ entry, cacheHint, isPreview }`; missing entry is `null` (not an error). Call `if (Astro.cache?.enabled) Astro.cache.set(cacheHint)`. Missing/invalid dynamic route: `return Astro.rewrite("/404")`.
- `getEmDashCollection("collection", { orderBy, limit, where })` → `{ entries, cacheHint, error? }`. Filters: `where: { template: "guide" }`, `where: { skill_category: term.slug }`. Use limits (home uses small limits; indices use 100; posts use 100) and explicit `published_at`/`publishedAt` ordering.
- **Links vs IDs:** repository convention (and latest EmDash runtime behavior) is to build public detail links with wrapper `entry.id` (e.g. `post.id`, `item.id`, `review.id`, `product.id`; live renders slugs like `/posts/soat-exito-descuento`). Stable content ID for taxonomy joins, `content={{ collection, id: entry.data.id, slug }}`, and `getTermsForEntries` is `entry.data.id`. Do not invent new link rules; copy the neighboring route pattern (`post.id` in posts, `item.id` in monitoring, etc.).
- Taxonomies: `getTaxonomyTerms("skill_category", { includeCounts: true })` gives terms + `count` for category cards; `getTerm("skill_category", slug)` gives the current term for detail routes (404 when missing); `getTermsForEntries("news", ids, "sector")` returns `Map<entryId, terms[]>` keyed by `entry.data.id`. Legacy live product terms use `product_cat`; new design taxonomy is `product_category`.
- Search: `enabledSearchCollections()` in `src/config/sections.ts` supplies the active collections, chip labels, description labels, and enabled page-template targets; pass them to `search(q, { collections, limit: 60 })`, which returns `{ items }` with `item.collection` and `item.id`; intersect with collection entries by `entry.data.id`. Disabled sections are excluded from results and copy. Search/filter forms are GET forms with URL params (`q`, `category`, `sector`, `range`) so state is shareable and reload-safe. The `/search` route is currently disabled in the registry; re-enable it with a CMS menu entry point.
- Optional/other failures: wrap optional data with `.catch(backendFallback("operation name", safeFallback))` from `src/utils/backend.ts`; do not silently swallow errors in required content queries. `getSiteSettings()` is resolved through `resolveBlogSiteIdentity()` (`src/utils/site-identity.ts`), which supplies fallback title/tagline/logo.
- `getSeoMeta(entry, { siteTitle, siteUrl: Astro.url.origin, path })` supplies title/canonical/description; pass SEO values plus `content` context to `Base.astro` so EmDash head/edit hooks work. `Astro.locals.user` controls EmDash edit/preview hooks; never treat theme/language/visual mode as authorization.
- PortableText: `<PortableText value={entry.data.content} />`; page blocks use `<PageBlocks blocks={...} />` or `<Blocks components={layoutBlockComponents} fallback={...} />`. Media helper `contentImageUrl(image, origin)` returns absolute `/_emdash/api/media/file/<storageKey>` for fallback metadata; page components use `CardImage`/EmDash media URLs. `sanitizeHref` for menu URLs; `decodeSlug` for dynamic params.

## 4. Global shell and design system

- **Brand (implemented in `src/styles/theme.css`):** dark blue `#1c1b40` base, purple `#5a42a3` accents/logo, lilac `#baaee9`, teal `#34dca2`, light gray `#f1f2f4`, ultra-light lilac `#e4e4f2`; headings Josefin Sans, body Poppins, mono JetBrains Mono. Dark is the default when no cookie exists; light mode = public info, dark = private info is visual classification only — never authorization. `theme.css` contains already-corrected WCAG AA semantic colors (e.g. light brand `#096a57` instead of `#0e8f74`; dark lilac `#baaee9`). Preserve `light-dark()` + `@supports` fallbacks and contrast ratios when editing tokens.
- **Layout `Base.astro`:** props `title`, `pageTitle`, `description`, `image`, `canonical`, `robots`, `type`, `publishedTime`, `modifiedTime`, `author`, `content`, `footerMenu` (default true), `lang` (default `es`). It fetches `getSiteSettings()`, `getMenu("primary")`, `getMenu("footer")`, and the Legal Wire snapshot in parallel. Primary and footer menu items are defensively filtered through `isSectionEnabledPath` from `src/config/sections.ts` (menus stay CMS-managed). It renders skip link, collapsible sidebar (desktop localStorage `jd:sidebar-collapsed`, icon rail at ≤1024px), mobile drawer with inert/focus trap/Escape, theme switcher (cookie `theme=light|dark|system`, default dark), Legal Wire ticker, a minimal topbar (mobile menu button and mobile brand only; no topbar search box or admin button), single `<main id="main-content">`, footer menu with brand tagline and `©` + `Información legal técnica · No es asesoría jurídica` (no footer widget area or social menu); `EmDashHead`/`EmDashBodyStart`/`EmDashBodyEnd` and `createPublicPageContext` preserve CMS hooks. `footerMenu={false}` is supported for `/legaton` (no footer menu) if re-enabled.
- **Navigation is CMS-managed:** `primary`/`footer` menus come from EmDash, not hardcoded arrays; `Base.astro` only filters items defensively through `isSectionEnabledPath`. `navIconFor(name, label)` in `src/utils/nav.ts` maps routes/labels to local inline SVG icons (Home, Legaton, Marketplace/tienda, Skills, Monitoring, Cine, Blogs/posts, Guides, API, FAQ, Terms, Privacy, Transparency, Nosotros/About, Fun, category) with `chevron-right` fallback; add a rule there when adding a new nav destination. `isActivePath` handles active states/trailing slashes.
- **Current seed labels:** primary menu `Home` (`/`), `Blogs` (`/posts`), `Guías` (`/guides`); footer menu `Términos` (`/terms`), `Privacidad` (`/privacy`), `FAQ` (`/faq`), `Nosotros` (`/about`). The footer no longer shows API Docs, Guías, Fun, Transparencia, RSS, or Buscar; the footer widget copy (`Blindaje legal y seguridad jurídica para todos.`), topbar search box, and admin button were removed. User-facing `Intelligence` is now `Blogs` (route `/posts` unchanged). User-facing `About` is now `Nosotros` (route `/about` unchanged; visible label, eyebrow `NOSOTROS // MISIÓN`, breadcrumb, and page title use `Nosotros`; `About` is only the historical Miro/Stitch name).
- **Section visibility and search:** `src/config/sections.ts` gates code-owned links, routes, and search; `src/middleware.ts` rewrites disabled-section paths to `/404`. Disabled: legaton, skills, monitoring, cine, marketplace (`/marketplace`, `/products`), search. Content stays in EmDash. `search.astro` derives collections, labels, description, and page-template targets from enabled registry sections; `404`, About, api-docs, and `pages/[slug]` hide links to disabled sections. Spanish UI copy must not use an em dash; use commas or periods.
- **UI conventions:** `jd-*` CSS classes; tokens from `tokens.css` overridden by `theme.css`; shared components in `src/components/ui/`; use `Icon.astro` local SVG (no icon fonts), `EmptyState` for empty collections/errors, `FilterBar` for GET filters, `Card`/`Chip`/`SectionHeader`/`Breadcrumbs`/`TocNav`/`Accordion` etc. for consistency. Charts need text alternatives; interactive components need keyboard/focus/reduced-motion support. One `<main>` and one primary `<h1>` per route; Spanish default `lang="es"`; page-level override only when genuinely needed.
- **Honesty rules (binding):** no fake live audits, compliance levels/metrics, chat answers, stock/checkout results, or global leaderboards; no remote hotlinked assets, Tailwind CDN, Material Symbols, or Stitch demo scripts; unavailable backend integrations are omitted or shown as explicit owner-blocked/empty states. No placeholder `href="#"`. No invented legal, privacy, team, impact, or endpoint claims. Use owner-supplied data/CMS entries; media must be local or EmDash-managed with usage rights.

## 5. Adding or changing things — workflows

### A. Change visual design or shell

1. Read `design/brand/DESIGN.md`, `design/brand/tokens.json`, `design/brand/theme.css`, and the page's `design/pages/<slug>/DESIGN.md` + PNG.
2. Edit tokens/semantic colors in `src/styles/theme.css` (keep `tokens.css` as base layer); edit `Base.astro` for global shell, or scoped `<style>` + shared `jd-*` classes in components/pages. Avoid page-local duplicate shells.
3. Verify WCAG contrast in both themes (light/dark/system), focus states, skip link, keyboard drawer/collapse, reduced motion, desktop and 320px mobile. Do not add remote fonts/CDNs/assets.

### B. Add a new page

1. Choose route under `src/pages/` (static `foo.astro` or dynamic `[slug].astro`); follow Astro route directories. Keep existing canonical URLs untouched unless owner explicitly approves redirects/renames.
2. Query content server-side with `getEmDashEntry`/`getEmDashCollection`; handle `null`/empty explicitly. For dynamic slugs: `const slug = decodeSlug(Astro.params.slug); if (!slug) return Astro.rewrite("/404");` then fetch, rewrite `/404` if missing (for products also reject whitespace-only `title`).
3. Wrap with `Base` (title, description, canonical, `content` if CMS entry, `type`, dates when relevant). Use `getSeoMeta`; include `Breadcrumbs`/`page-header`/`jd-page-title` as neighboring routes do; ensure exactly one `<main>`/`<h1>`.
4. If page is fixed/CMS-editable: add a page entry with fixed slug + `template` in seed/admin; if it needs structured sections, use `layout` block types (`hero`, `rich_text`, `cta`, `metric_grid`, `terminal_panel`, `chart`) and register any new block type. Add template to `PAGE_TEMPLATE_ROUTES` in `src/pages/search.astro` and update route mapping (`hrefForResult`); page-template targets are filtered to enabled registry sections.
5. If it should appear in navigation: add an item to the `primary` or `footer` menu (CMS/admin or seed). For a new nav destination add a `navIconFor` rule. For a new collection or section, register it in `src/config/sections.ts` (`SECTIONS` with `enabled`, `paths`, and optional `search` collection config/labels) and add `hrefForResult` handling in `search.astro`; `search.astro` derives collections/labels/description from `enabledSearchCollections()` and `Base.astro` filters menu items through `isSectionEnabledPath`. Regenerate types.
6. Empty state + invalid slug + missing optional media + mobile layout are part of done. Add verification evidence.

### C. Add or change an EmDash collection / field / taxonomy

1. Treat `seed/seed.json` as the single authoritative schema source (`package.json#emdash.seed`). Make additive changes only in this redesign unless owner explicitly approves destructive cleanup: optional fields, new collections, new taxonomies/terms, new block versions.
2. Match existing field naming/types (string, text, portableText, image, select, multiSelect, integer, blocks, repeater, url); add `search`/`seo` supports where needed; mark frequently filtered/sorted scalars indexed. Never hand-edit `emdash-env.d.ts`; regenerate it from the active schema after changes (EmDash dev/schema tooling) and review the diff.
3. Update page queries and `emdash-env.d.ts`-typed interfaces; add route coverage/empty states; update `src/utils/nav.ts` labels/format helpers if needed; update seed demo content separately from schema. Keep `seed/wayback-import.json` untouched as non-authoritative sample/legacy data.
4. **Never apply schema or content writes to staging/production without explicit owner approval.** Rehearse on a disposable DB copy first (see §6). Apply additive schema before deploying code that reads new fields; for removals reverse that order and get explicit approval.
5. **Locale trap:** `seed/seed.json` has `defaultLocale: "es"`, but production is configured with locale `en` (all existing content and imported demo content are locale `en`). Running a raw seed/migration on production creates `es` taxonomy definitions/content that locale-scoped reads may ignore and logs warnings. For live imports/migrations, set the filtered seed `.defaultLocale = "en"` and menu `.locale = "en"` unless you intentionally migrate the site locale. Never create duplicate locale rows casually. Empty `es` taxonomy defs were cleaned from production in Dec 2026; verify with `select name,locale from _emdash_taxonomy_defs`.

### D. Add content / demo content / edit copy

- Content lives in EmDash collections; edit via `/_emdash/admin` for normal editorial changes. Seed content is for fresh DBs and deliberate live imports; never overwrite live rows with sample data accidentally.
- Current production demo import was **selective**: `pages` fixed `home` + 4 guide pages, 8 `skills`, 5 `news`, 4 `cinema_reviews`, 6 `faqs`, `skill_category` 9 terms, `sector` 6 terms, byline update, primary/footer menus, widget areas, and 4 settings values. Demo `posts` and demo `products` were deliberately **not** imported — live posts/products remain authoritative real content.
- Seed content has no media references; keep `--skip-media` unless you have verified/upload local media. Never drop or overwrite `/opt/jurisdata/emdash/uploads` (354 files at last check).
- Approved Spanish site copy is in `design/brand/DESIGN.md` / `seed/seed.json` (`home` hero copy: “Sabemos que no sabes preguntarle a la IA…”, hero CTAs `VER BLOGS` → `/posts`, `CONOCE NUESTRA MISIÓN` → `/about`, final newsletter CTA: heading “Recibe el brief legal para legal engineers” / button “Suscribirme al boletín” → `mailto:hablemos@jurisdata.me?subject=Suscribirme%20al%20bolet%C3%ADn`). Home order is hero → Blogs module (`FORO` eyebrow, `Blogs` title, latest posts) → newsletter CTA; the CTA is the CMS `pages.home` `cta` block with no code override. If the home hero falls back to a plain page header, check whether `pages` entry `home` exists and its `layout` hero block is published; on a fresh DB run the seed, on production use the selective import/backup procedure. Spanish UI copy never uses an em dash; use commas or periods.
- Cleanup PR #11 seed changes (fresh DB): primary/footer menu subsets, home hero/excerpt/content and newsletter CTA via the `pages.home` `cta` block, and site tagline/meta without skills/inteligencia/monitoreo wording. The live CMS content migration for these (menus, home layout CTA/hero/excerpt, footer `About`→`Nosotros` label) has **not** been applied to production yet; it is pending owner approval, a backup, and a disposable-copy rehearsal.

### E. Issue-first workflow and PRs

- Check for an existing issue before starting work. If the owner has not created one, create a proposed issue with `.github/ISSUE_TEMPLATE/implementation-task.md`.
- New issues enter the Website project **Backlog** until work starts; the project's built-in automation moves an issue to **In progress** when a PR links it. If work starts before a PR exists, update the Status field manually when possible, unless the owner directs otherwise.
- Implementation may start once the issue exists, but do not open or request a PR until the owner reviews and approves the issue. Agents must not self-approve or treat silence as approval.
- Open every PR against the approved issue and put `Closes #<issue>` in the PR body (`.github/PULL_REQUEST_TEMPLATE.md`). The `Require linked issue` CI check fails PRs without a linked issue.
- If the owner changes scope during implementation, update the issue before opening the PR.

## 6. Production operations (`hetz1`)

**Scope:** production is `root@hetz1` → `/opt/jurisdata`; frontend container `jurisdata-emdash-1` (compose service `emdash`) behind nginx. Do not touch nginx/mariadb/wordpress/DNS/secrets unless the user explicitly asks. Disk `/` is tight (~1.3 GB free; 97% used after deploy; Docker build cache ~4–5 GB reclaimable). Avoid repeated full image builds; clean staging artifacts and untag unused test images when done. Do not delete other projects' images/volumes.

**CI code deploy:** `.github/workflows/ci-hetz1.yml` runs a GitHub-hosted deploy job on every push to `main` (setup and security model: `docs/ci-deploy.md`). The job joins Tailscale and SSHes as non-root `jurisdata-deploy` to the root-owned `/usr/local/sbin/jurisdata-deploy` wrapper, which accepts only a SHA equal to current public `origin/main` and runs `scripts/deploy-hetz1.sh`. No self-hosted runner is used. The script performs the code-only backup/sync/build/cutover/verification sequence below, skips rebuild/restart when runtime files are unchanged, preserves `uploads/`, data volume, and `.env*`, auto-rolls back post-cutover failures, and never applies seed/schema/content/migration writes—those remain on this manual runbook with explicit owner approval.

**Current state as of Dec 2026 deployment (verify with commands before relying on counts):**
- **One source of truth:** `main` contains the design implementation (`design/handoff`, PR #8), live-data compatibility (`84ee081a6f`), the private daily brief (`d7eaa59`, `8256baa`), and the repo skills/docs (`13affc9` plus follow-up docs). Merge commit `3d8a7e6` unified these on `main`; production source `/opt/jurisdata/emdash` is synchronized to `main` (preserving `uploads/`). Work on short-lived branches, merge into `main`, then deploy from `main`; do not recreate a separate production overlay.
- Image `jurisdata-emdash:latest` was tested against a production snapshot before rollout; runtime files in `main` were identical to that tested production source at unification (only docs/design files were added), so no image rebuild was needed then. Rebuild only when runtime source changes. Container `jurisdata-emdash-1` runs the image, data volume mounted at `/app/data`, uploads at `/app/uploads`.
- Live DB after schema + selective demo import: `ec_posts=243`, `ec_pages=42` (37 existing + 5 demo pages), `ec_products=35`, `ec_skills=8`, `ec_news=5`, `ec_cinema_reviews=4`, `ec_faqs=6`; uploads 355 files (one owner upload on Dec 20 14:00 predated the source sync; verify counts). Configured locale `en`; taxonomy defs present `en`: `category`, `tag`, `product_cat`, `product_tag`, `sector`, `skill_category`; `skill_category` 9 terms, `sector` 6 terms, live products use legacy `product_cat` (9 terms); `product_category` has 0 terms (so marketplace/detail fallback to `product_cat` is active). No design media uploaded (seed had no media refs). Settings updated to approved title/tagline/date/timezone (`America/Bogota`), menus primary/footer `en` (8 items each, design labels), 6 widgets across sidebar/footer.
- **PR #11 cleanup migration is NOT live yet:** production still has the old CMS content and menus (primary/footer 8 items each, old home layout, footer `About` label) and no PR #11 code deploy. The CMS content migration for PR #11 (primary/footer menu subsets, home layout CTA/hero/excerpt, footer `About`→`Nosotros` label) is pending owner approval, a backup, and a disposable-copy rehearsal; do not describe it as deployed.
- Latest pre-design backup: `/opt/jurisdata/backups/pre-design-20261219-190813` (DB snapshot, source+uploads tar, schema seed; old image tag `jurisdata-emdash:pre-design-20261219-190813`). Pre-demo-content backup: `/opt/jurisdata/backups/pre-demo-content-20261219-212434` (DB snapshot, stopped raw data volume, seed). Pre-main-sync source backup: `/opt/jurisdata/backups/pre-main-sync-20261220-174852` (source excluding uploads). Back up again before new changes.

### Safe deploy / migration runbook

1. **Backup first** (while running is fine for consistent DB snapshot; source/upload tar; after stopping copy raw volume):
   - `TS=$(date -u +%Y%m%d-%H%M%S); BK=/opt/jurisdata/backups/pre-<change>-$TS; mkdir -p "$BK"`
   - `docker tag jurisdata-emdash:latest "jurisdata-emdash:pre-<change>-$TS"`
   - `tar -czf "$BK/emdash-source-uploads.tgz" -C /opt/jurisdata emdash`
   - Consistent DB snapshot via `@libsql/client` (`VACUUM INTO '/out/data.db'`) using the app image's node_modules or a Node helper container; verify `PRAGMA integrity_check` and content counts.
   - After `cd /opt/jurisdata && docker compose stop emdash`, copy raw `/var/lib/docker/volumes/jurisdata_emdash_data/_data/.` into `$BK/data-volume/`.
2. **Prepare targeted seed** locally from `seed/seed.json`; validate first with `node /app/node_modules/emdash/dist/cli/index.mjs seed /seed.json --validate`. For schema-only additive migration:
   ```bash
   jq 'del(.content,.bylines,.menus,.settings,.widgetAreas,.redirects,.sections)
       | .defaultLocale = "en"
       | .taxonomies |= map(.terms = [])' seed/seed.json > /tmp/schema-update.json
   ```
   For selective content/config import, filter `.content`/`.taxonomies`/etc. to intended entries and set `.defaultLocale = "en"` + menu `.locale = "en"`; keep `collections`/`blockTypes` out if schema is already current. Never run raw `seed/seed.json` over production: it contains demo posts/products and Spanish locale settings and can overwrite/duplicate.
3. **Stop only emdash**, apply seed with the tested image while mounted `/app/data` + uploads, then restart:
   ```bash
   cd /opt/jurisdata && docker compose stop emdash
   docker run --rm --memory=1024m --memory-swap=1536m \
     --env-file /opt/jurisdata/.env -e EMDASH_SITE_URL=https://jurisdata.me \
     -v /var/lib/docker/volumes/jurisdata_emdash_data/_data:/app/data \
     -v /opt/jurisdata/emdash/uploads:/app/uploads \
     -v "$BK/schema-update.json:/seed.json:ro" \
     jurisdata-emdash:latest \
     node /app/node_modules/emdash/dist/cli/index.mjs seed /seed.json \
     --database /app/data/data.db --no-content --on-conflict=update --skip-media
   ```
   (For content import omit `--no-content`; only omit `--skip-media` if verified media refs/uploads are intentional.) Rehearse on a copy first. inspect seed output counts and DB/upload counts.
4. **Source sync when code changes:** always export the merged `main` tree (never an unmerged feature branch or ad-hoc composite), and preserve `uploads/`:
   ```bash
   rm -rf /tmp/jurisdata-main && mkdir -p /tmp/jurisdata-main
   git archive main | tar -x -C /tmp/jurisdata-main
   rsync -rltzc --delete --exclude 'uploads/' --exclude 'data/' --exclude '.git/' \
     /tmp/jurisdata-main/ root@hetz1:/opt/jurisdata/emdash/
   ssh root@hetz1 'find /opt/jurisdata/emdash -path /opt/jurisdata/emdash/uploads -prune -o -exec chown 501:50 {} +'
   ```
   Build/test image (`docker compose build emdash` or reuse previously tested image by tagging it `jurisdata-emdash:latest`), then `docker compose up -d --no-build emdash`; wait for internal `http://127.0.0.1:4321/` 200. The public site is `https://jurisdata.me`.
5. **Verify live:** status 200 for enabled routes `/`, `/posts`, `/guides`, `/faq`, `/about`, `/transparency`, `/terms`, `/privacy`, `/fun`, `/api-docs`; disabled sections return 404 while the registry disables them (`/legaton`, `/skills`, `/monitoring`, `/cine`, `/marketplace`, valid `/products/[slug]`, `/search`); blank-title product 404 (if marketplace is enabled); valid post/hero image URL via optimizer 200 (`/_image?...`, webp) and direct media 200; `/daily-brief` and `/daily-brief/YYYY-MM-DD` anonymous 404; `/_emdash/admin` 302; container logs free of new errors/locale warnings; DB integrity `ok` and content/upload counts unchanged (unless intentional import).
6. **Rollback:** stop emdash; restore source tar (preserve current/newer uploads unless restoring them deliberately), restore `$BK/data-volume` or `$BK/data.db` (remove `-wal`/`-shm` when restoring a vacumed snapshot), tag `jurisdata-emdash:pre-<change>-$TS` as `latest`, `docker compose up -d --no-build emdash`.

### Live-data landmines (learned from production)

- **Blank product titles:** production has published products with blank title/content (22 of 35 at last check). Home/marketplace filter `product.title?.trim()`; `/products/[slug]` returns 404 for missing/blank-title records. Do not seed around this or delete rows casually.
- **Legacy product categories:** live products are classified with `product_cat` (legacy, 9 terms); design taxonomy `product_category` has zero terms. `/marketplace` and `/products/[slug]` fall back to `product_cat` when `product_category` terms/assignments are empty. **Do not seed `product_category` terms on live without also migrating product assignments**, or fallback will disable and categories/filters go empty. (If you later implement better fallback logic, preserve legacy category chips and filters.)
- **Locale mismatch:** configured locale is `en`; raw seed is `defaultLocale: "es"`. New content/taxonomies/menus must use locale `en` (or intentionally reconfigure i18n). Watch EmDash warning `Taxonomy rows use locales outside the configured locales (en)`.
- **Existing content is authoritative:** initial deploy was additive schema only; later demo content was selectively imported after explicit owner request. Do not overwrite 243 real posts or 35 live products with demo seed entries; don't delete current content. `pages` count includes 5 demo pages (`home` + 4 `guia-*`); 37 original pages preserved.
- **Hidden sections are code-gated, not deleted:** `/legaton`, `/skills`, `/monitoring`, `/cine`, `/marketplace`, `/products/*`, and `/search` return `/404` via `src/middleware.ts` while disabled in `src/config/sections.ts`. Content stays in EmDash; re-enable with `enabled: true` plus CMS menu entries, then deploy code. Live menus/content are not yet migrated for PR #11 (see above).
- **Daily brief privacy:** `/daily-brief` routes are part of `main`; anonymous/unauthorized returns plain 9-byte `Not Found` (404) with `private, no-store`, noindex and strict CSP; allowlist is in `src/lib/daily-brief-access.ts` (3 developer accounts). Never expose it in nav/search/sitemap; test anonymous 404 and logged-in allowlisted 200 where possible. New daily brief artifacts require rebuild/redeploy because `daily-brief/archive/*.html` are bundled by `import.meta.glob` at build time.
- **Typecheck baseline:** `npm run build` passes; `npm run typecheck` is **not green** — expected baseline at last patch: **60 errors, 0 warnings, 5 hints** (`scripts/wp-to-emdash.js` 41, `src/utils/html-to-portable-text.ts` 19). Do not claim green typecheck; compare errors in touched files and don't rewrite unrelated migration tooling. Design docs quote an older 64-error baseline; use the current measured baseline.
- **Verification environment:** public curl + DOM checks are reliable. Headless Chromium page screenshots sometimes stall with `renderer stopped drawing`; if that happens, verify rendered HTML with curl, EmDash queries, and browser DOM (`scrollWidth === innerWidth` at 320px, image `naturalWidth`, accordion/filter interactions) rather than claiming visual screenshots you did not get. Lazy-loaded images below the fold may show `naturalWidth=0` until scrolled; verify the actual image URL HTTP 200/webp instead.
- **Operations traps:** never run `docker compose down` (would touch other services); only `stop emdash`/`up -d emdash`. Preserve `/opt/jurisdata/emdash/uploads` when rsyncing source. `docker compose config --images` lists other service images; default app image is `jurisdata-emdash:latest`. Clean `/srv/...` staging directories and temp browser/tunnel artifacts after rehearsal; existing backups under `/opt/jurisdata/backups/` are intentional.

## 7. Verification checklist (definition of done)

- `npm run build` succeeds; `npm run typecheck` compared to documented 60-error baseline; `git diff --check` clean.
- Rehearsed changes against a disposable copy of the current schema/data; never wrote to production without explicit approval; backups exist for every live write.
- All enabled routes render 200 with real content, empty state when collection empty, and 404/rewrite for invalid slugs/drafts; disabled-section routes return 404; search/filter params work via GET and reload/share.
- One `<main>`, one primary `<h1>`, correct `lang`, skip link/focus, accessible names/ARIA, keyboard controls, reduced motion, chart text alternatives, AA contrast in both themes; 320px width has no horizontal overflow.
- Images/media resolve (EmDash media URL or optimizer); missing optional media does not break layout.
- CMS editing/head/body hooks and `content` context still functional; menu/footer/site settings drive shell; CMS menus are filtered through `isSectionEnabledPath`; disabled sections return 404 and never appear in nav/search/results; Legaton has no footer menu when enabled; private daily brief stays private; Spanish UI copy has no em dash.
- No secrets/tokens/cookies in diff, logs, or docs; no fake data or placeholder links.

## 8. Daily brief quick reference

- Files live in `main`/production: `daily-brief/` (`template.html`, `build.py`, `data-YYYY-MM-DD.json`, `archive/`), `Skills/resumen-diario-noticias/SKILL.md`, `daily-brief/README.md`, `src/lib/daily-brief-access.ts`, `src/lib/daily-brief-artifacts.ts`, `src/pages/daily-brief/index.ts` and `[date].ts`.
- Build: `python3 daily-brief/build.py daily-brief/data-HOY.json HOY daily-brief/archive --idioma es` (validates schema/rules; writes self-contained HTML/MD).
- Page is private, no public nav/search links; returns same plain 404 for anonymous/unknown-date/non-allowlisted authenticated users. To view: log in at `https://jurisdata.me/_emdash/admin/` as allowlisted developer, then open `/daily-brief`. Rebuild/redeploy after changing archive HTML.
- Always deploy from updated `main`; the daily brief and website code now live together there. Never deploy from an older feature/design branch that predates the daily brief.

## 9. Session history / decisions worth remembering

- PR #8 design implementation landed on `origin/design/handoff` (merge `cb18d3f`), built on EmDash 1.8 upgrade. Production still contained `main`'s daily-brief functionality; initial production deploy combined design branch + main daily-brief overlay rather than discarding daily brief.
- Initial live schema migration was additive only using a filtered seed (no content/byline/menu/widget/settings/taxonomy terms): created `skills`, `news`, `cinema_reviews`, `faqs` collections, new fields/taxonomies, 6 block types; old live content stayed untouched.
- Live-data compatibility patch (`fix/live-data-compat`, commit `84ee081a6f`) filtered blank products, added `product_cat` legacy fallback, and 404ed blank product details. Production image tested against a snapshot of the migrated production DB before cutover; live deploy without content loss verified by counts and routes.
- A follow-up request asked why approved hero copy was missing live: production had schema only, no `pages.home`/new collection content; imported selective demo content (skills/news/cinema/faqs/home/guides + menus/widgets/settings) while keeping real posts/products, then fixed locale mismatch and removed empty `es` taxonomy definitions. Live counts/state above are the result.
- Dec 20, 2026: merged `fix/live-data-compat` (design/handoff + live-data fix + new skill docs) with `origin/main` (daily brief) into `main` — conflict-free merge commit `3d8a7e6`; this eliminated the old composite source. Production source `/opt/jurisdata/emdash` was synchronized to `main` while preserving `uploads/`; runtime files matched the tested image, so no rebuild, restart, or DB/content change was needed.
- New repo skill docs (`Skills/jurisdata-web/SKILL.md`, `AGENTS.md`) are documentation only; no runtime or DB change was made while writing them.
- Dec 2026 cleanup PR #11 (`home-cleanup`, stacked PR #17 for later visual/branding work): owner-approved information cleanup — typed section registry + middleware 404 gating for hidden sections/search, user-facing Intelligence → Blogs and About → Nosotros, home order hero → Blogs → newsletter CTA (CMS block, no code override), removed home sections, simplified footer/topbar, and fresh-DB seed updates. Code/seed changes live on the branch; the production CMS content migration (menus, home layout CTA/hero/excerpt, footer About→Nosotros label) is **not** applied yet and is pending owner approval, backup, and disposable-copy rehearsal.
