# Design agent implementation contract — JurisDATA

This is the **authoritative execution brief** for the design agent implementing the JurisDATA redesign. It supersedes the earlier implementation notes in this file and resolves route, content-model, accessibility, and validation ambiguities found during planner review.

The design sources remain in this branch. The branch now also contains current `main`, including **EmDash 1.8.0**, so implementation must target the 1.8 APIs and the existing Node/SQLite deployment.

> **Post-handoff owner-approved cleanup (Dec 2026: cleanup PR #11):** The Miro/Stitch handoff below is the original design source. Current owner-approved cleanup decisions supersede conflicting notes: hidden sections (Legaton, Skills, Monitoreo, Cine, Marketplace, search) are disabled in the typed `src/config/sections.ts` registry (`SECTIONS` enabled flags + path prefixes) and `src/middleware.ts` returns the standard 404 while disabled; content stays in EmDash and menus stay CMS-managed (filtered defensively through `isSectionEnabledPath` in `Base.astro`). User-facing `Intelligence` is **Blogs** (`/posts` unchanged) and `About` is **Nosotros** (`/about` unchanged); the topbar search box/admin button and footer widget copy are removed. Home order is hero → Blogs module (`isHomeModuleEnabled("blogs")`) → newsletter CTA (the CMS `pages.home` `cta` block, with no code override) after removing `JURISDATA // PANEL`, `DATOS DEL SITIO`, `MÉTODO`, `COMPLIANCE`, and `MARKETPLACE`. Spanish UI copy never uses an em dash. Code and seed updates are on PR #11 (`home-cleanup`); the production CMS content migration (menus, home layout CTA/hero/excerpt, footer `About`→`Nosotros` label) is **not** applied yet and is pending owner approval, a backup, and a disposable-copy rehearsal. See `SITE-STRUCTURE.md` §3.1 and `brand/DESIGN.md` §11.

## 1. Mission

Turn the **21 chosen design templates** into production Astro/EmDash routes and reusable components. Do not ship the Stitch HTML files as the site.

The finished implementation must:

- preserve EmDash server rendering and CMS editing;
- preserve existing public URLs where they already fit;
- apply the final Miro brand rules and per-page fix comments;
- use real content queries and real interactions, not demo behavior;
- work with seeded content, newly created content, missing optional media, and empty collections;
- meet the responsive, keyboard, screen-reader, contrast, and reduced-motion requirements in [`agent/VERIFICATION.md`](agent/VERIFICATION.md).

## 2. Read in this order

1. **This file** — binding execution rules and delivery phases.
2. [`agent/ROUTE-MATRIX.md`](agent/ROUTE-MATRIX.md) — canonical route, source spec, data source, and acceptance target for every template.
3. [`SITE-STRUCTURE.md`](SITE-STRUCTURE.md) — Miro information architecture and global navigation rules.
4. [`brand/DESIGN.md`](brand/DESIGN.md), [`brand/tokens.json`](brand/tokens.json), and [`brand/theme.css`](brand/theme.css) — final palette, typography, spacing, and component direction.
5. [`agent/CONTENT-MODEL.md`](agent/CONTENT-MODEL.md) — required content types, fields, taxonomies, menus, seed synchronization, and production-migration guardrails.
6. [`pages/README.md`](pages/README.md), each `pages/<slug>/DESIGN.md`, and its linked final PNG in `miro/images/` — page-to-source mapping, final visual reference, and Miro fix comments (About has no PNG).
7. Each page's `index.html`, `styles.css`, and `tailwind.config.js` — older Stitch implementation reference.
8. [`agent/VERIFICATION.md`](agent/VERIFICATION.md) — required proof before handing work back.

### Source-of-truth order

1. **Miro final designs and fix comments** win over Stitch.
2. **Final brand rules** in `brand/DESIGN.md` win over fonts/colors in generated HTML.
3. **This contract and its route/content matrices** win for canonical URLs, data modeling, safety, and acceptance criteria.
4. **Stitch HTML/CSS** is a structural reference only.

About is the exception: it has no final Miro mockup, so its last Stitch draft is the design reference and needs explicit owner visual approval.

Final Miro mockups are embedded in [`miro/images/`](miro/images/) (25 PNGs: six Home cluster images and one for each other Miro-designed page). Open the linked PNG from each `pages/<slug>/DESIGN.md` as the primary visual reference and apply its fix comments. About has no Miro mockup and remains Stitch-only. If a detail is still ambiguous after comparing the PNG, text fixes, and Stitch export, do not invent it; record the delta in the implementation PR.

**Mockup artifacts are not instructions.** Planner visual review found that some PNGs still contain placeholder `CYBER-CORE`/`LEGATONAI` branding, older hero copy, demo metrics, simulated live feeds, and inconsistent top/bottom navigation shells. Do not copy those artifacts. Use the JurisDATA identity and approved copy, the global left-sidebar/collapsible-rail and footer rules in this contract, and the no-fake-data rules below. Text fix comments override older text visible in a PNG. In particular, Home skill counts and Monitoring metrics such as audit counts or non-compliance rates must come from real content fields or be omitted.

## 3. Binding planner decisions

These decisions remove ambiguity in the earlier handoff. The owner can change them in the implementation issue, but the agent must not silently choose a different interpretation.

### Routes

- “21 pages” means **21 design templates**, not exactly 21 URLs. Dynamic routes, `/search`, `/404`, and `/rss.xml` remain supported.
- Preserve existing URLs where they fit: `/posts`, `/posts/[slug]`, `/category/[slug]`, `/tag/[slug]`, `/products/[slug]`, and `/pages/[slug]`.
- The Intelligence feed remains at `/posts`; do not rename it to `/intelligence` in this design pass.
- Add only the net-new routes listed in [`agent/ROUTE-MATRIX.md`](agent/ROUTE-MATRIX.md).
- Do not introduce a round of route renames, redirects, or SEO migrations unless the owner explicitly adds them to the issue.

### Content and schema

- Reuse `posts`, `pages`, and `products` where the route matrix says so.
- Add the explicitly listed content types and taxonomies for Skills, Monitoring, Cinema, and FAQs. Guides use `pages`; they do not require another collection.
- Seed changes initialize **fresh databases only**. They do not evolve the production database.
- Use additive schema changes only in this design pass. No field, collection, taxonomy, relation, or content removals.
- Never run schema or content writes against staging/production without explicit owner approval. Rehearse any proposed live migration on a disposable copy first.
- Keep one authoritative seed at `seed/seed.json`; do not leave a competing `.emdash/seed.json` that silently overrides it.
- Regenerate `emdash-env.d.ts`; never hand-edit that generated file.

### Presentation and behavior

- Default the visual theme to **dark**, while retaining an accessible light/dark/system preference control.
- “Light = public information” and “dark = private information” are visual classification rules, **not authorization**. Private data must be protected by server-side EmDash authentication/authorization and must never be exposed merely because a user switches themes.
- Use Spanish as the default document language (`lang="es"`, or `es-CO` when appropriate), with a page-level override for genuinely English content.
- Use Miro's Spanish copy where supplied. Do not invent legal claims, team facts, impact metrics, certifications, endpoints, or customer results.
- Do not ship Tailwind CDN, remote runtime font stylesheets, Material Symbols font loading, remote image hotlinks, Stitch demo scripts, or `href="#"` placeholder links. The existing Astro build-time font provider is fine.
- Do not simulate live audits, compliance levels, system logs, chat responses, prices, stock, or leaderboard data. Unsupported services must be omitted, replaced with an honest empty/owner-confirmation state, or escalated in the issue.

## 4. Current baseline and known debt

- `emdash`: **1.8.0**
- `astro`: **7.5.2**
- Rendering: `output: "server"` with `@astrojs/node` standalone
- Database/storage: local SQLite and local media
- Existing collections: `posts`, `pages`, `products`
- `npm run build`: passing on the merged baseline
- `npm run typecheck`: **64 pre-existing errors** on the baseline:
  - 46 in `scripts/wp-to-emdash.js`;
  - 19 in `src/utils/html-to-portable-text.ts`, including a corrupted line 8;
  - 6 in `src/pages/products/[slug].astro`.
- `emdash-env.d.ts` is stale and currently declares only `pages` and `posts`, not `products`.

The agent must not claim a green typecheck unless it actually passes. Compare against this baseline, fix errors in files touched by the redesign, regenerate types after schema work, and report any remaining legacy errors explicitly. Do not rewrite the WordPress migration tooling as an unrequested side quest.

## 5. Delivery phases

Complete the phases in order. Small, reviewable commits are preferred.

### Phase 0 — Baseline and implementation setup

- Confirm the EmDash 1.8 dependency baseline and record build/typecheck results.
- Regenerate stale content types from the active local schema.
- Repair type errors in templates that the redesign will touch, especially `src/pages/products/[slug].astro`.
- Create the shared component/style structure required by the phases below.
- Do not change production data or deployment configuration.

**Exit:** build passes; baseline differences are documented; no generated file is hand-edited.

### Phase 1 — Brand tokens and fonts

- Apply the JurisDATA palette and type scale through `src/styles/theme.css` and the existing token system; keep `src/styles/tokens.css` as the default layer.
- Load **Poppins** for body, **Josefin Sans** for headings, and **JetBrains Mono** for code/metadata through `astro.config.mjs` and the Astro font components in `Base.astro`.
- Implement dark-first behavior and mirror fallback values for browsers without `light-dark()` support.
- Correct the semantic contrast failures documented in [`agent/VERIFICATION.md`](agent/VERIFICATION.md). The original brand palette can remain for decorative accents; text and meaningful icons need accessible semantic variants.

**Exit:** both themes use the final fonts/palette, default dark works without a cookie, and normal/large text meet WCAG AA contrast.

### Phase 2 — Global shell and shared components

Rework `src/layouts/Base.astro` and add reusable components for:

- left sidebar navigation with an expanded state and a thin, icon-only collapsed rail;
- the horizontal JurisDATA logo from site settings/media;
- CMS-managed primary, footer, and optional social menus;
- the existing EmDash search and admin/editing hooks;
- footer variants, including no footer menu on Legaton;
- buttons/links, cards, chips, form fields, filters, terminals, metadata lists, accordions, data tables, empty states, and accessible SVG icons/charts.

Use local inline SVG icons with `currentColor`; do not add a runtime icon-font dependency. Keep one `<main>` landmark and one primary `<h1>` per route. Add a skip link, visible focus states, accessible names, and `prefers-reduced-motion` handling.

**Exit:** the shell works at desktop and mobile widths, navigation remains operable when collapsed, and no page nests a second `<main>` inside the base layout.

### Phase 3 — Content model and fresh-seed fixtures

Implement [`agent/CONTENT-MODEL.md`](agent/CONTENT-MODEL.md) locally:

- additive collection/field/taxonomy/menu changes;
- versioned page blocks where structured landing-page content is needed;
- representative Spanish sample entries for fresh-database design verification;
- generated TypeScript types;
- empty states for every collection-driven route.

Sample content is for fresh local setups only. It must not be pushed into an existing production database as a side effect of deployment.

**Exit:** a disposable fresh database can complete `/_emdash/admin/setup` with and without sample content, and every route renders correctly in both cases.

### Phase 4 — Routes and interactions

Implement the route matrix in this order:

1. Home and Legaton;
2. Intelligence, Monitoring, and Cinema editorial routes;
3. Skills index and category detail;
4. Marketplace and product detail;
5. FAQ, Terms, Privacy, Transparency, Guides, API Docs, and About;
6. Fun/Snake last, after the shared shell and accessibility patterns are stable.

Use GET forms and URL search parameters for shareable server-side search/filter states. Use EmDash collection/entry/search/taxonomy APIs rather than loading entire collections into browser JavaScript. Every control must have a real destination or an explicitly documented owner-blocked state.

**Exit:** every row in [`agent/ROUTE-MATRIX.md`](agent/ROUTE-MATRIX.md) meets its route-specific acceptance target.

### Phase 5 — Verification and handoff

- Run all automated and manual checks in [`agent/VERIFICATION.md`](agent/VERIFICATION.md).
- Verify content editing in Admin changes the public route.
- Verify invalid slugs return the site 404 and drafts are never public.
- Check keyboard, touch, responsive, contrast, reduced-motion, and empty/missing-media states.
- Update the implementation PR with route evidence, remaining visual deltas, schema/migration notes, and any owner decisions still needed.

**Exit:** all applicable checklist items are proven, not merely marked complete.

## 6. Out of scope

Unless the owner adds them explicitly to the implementation issue:

- Login/Signup, Operator Dashboard, old duplicate screens, and unselected Skill/Protocol detail screens;
- unlabeled Miro concept images and the unused `Silk`/`Lumina Tactile` systems;
- the unclear “fotomultas” general tasks;
- real Legaton AI/chat inference, payments/token economy, PDF generation, live infrastructure telemetry, or a global leaderboard backend;
- production schema writes, content imports, deployments, DNS, or secret changes;
- wholesale route/SEO migrations and destructive content-model cleanup.

Only the mapped `design/pages/producto/` Protocol Detail design is in scope; other Stitch-only protocol/skill screens are not.

## 7. Definition of done

The implementation is ready for owner review only when:

- all 21 route-matrix rows are implemented and checked;
- all unambiguous Miro fix comments are addressed, especially Home and Monitoreo;
- global navigation/footer/theme rules work, including the Legaton footer exception;
- CMS-managed copy, menus, media, and collection entries are editable rather than hardcoded;
- search/filter/accordion/tab/game interactions are real, keyboard-operable, and honest about data sources;
- there are no dead links, fake live metrics, remote demo dependencies, or exposed secrets;
- `npm run build` passes and typecheck has no new errors versus the documented baseline;
- fresh-setup, existing-schema, empty-content, missing-media, responsive, and accessibility checks are documented;
- any remaining Miro visual delta or owner-blocked backend integration is listed explicitly in the PR.
