# Implementation guide — for the developer building the JurisDATA site

Everything needed to build the **21 chosen pages** in this Astro/EmDash repo. Read this first, then `SITE-STRUCTURE.md`, then `brand/DESIGN.md`.

## 1. Status: ready?

**Yes, with one external item:** the Miro mockup image binaries are not in the repo (Miro renders them on canvas; no API download). The developer can view them on the [Miro board](https://miro.com/app/board/uXjVHByuwX8=/) or the owner downloads them via right-click → Download.

Source of truth order:

1. **Miro board (final)** — final page designs + fix comments + final palette/typography + sitemap.
2. **`design/SITE-STRUCTURE.md`** — planned structure from the Miro sitemap graph, nav/footer/theme rules.
3. **`design/brand/`** — palette, typography, tokens, `theme.css`.
4. **`design/pages/<slug>/index.html` + `styles.css` + `tailwind.config.js`** — Stitch exports: useful markup/CSS reference, **older than Miro fixes**.

> Stitch exports are earlier iterations. Where a Miro fix comment exists, the comment wins. Stitch HTML is not production code: it uses Tailwind CDN (`cdn.tailwindcss.com`), Google Fonts, Material Symbols and `Plus Jakarta Sans`; this repo has no Tailwind and the final fonts are `Josefin Sans` + `Poppins`.

## 2. Read in this order

| Order | File | Why |
|---|---|---|
| 1 | [`SITE-STRUCTURE.md`](SITE-STRUCTURE.md) | What pages exist, how they connect, nav/footer/theme/search rules |
| 2 | [`brand/DESIGN.md`](brand/DESIGN.md) | Brand + design system rules (palette, type, spacing, elevation, shapes, components, copy) |
| 3 | [`brand/theme.css`](brand/theme.css) + [`brand/tokens.json`](brand/tokens.json) | Ready overrides + machine tokens |
| 4 | [`pages/README.md`](pages/README.md) | Page → Miro image → Stitch screen table |
| 5 | [`pages/<slug>/DESIGN.md`](pages/) | Per page: Miro image ref, fix comments, Stitch source + prompt |
| 6 | [`miro/pages.json`](miro/pages.json) | Fix comments as data, general tasks, brand notes, palette stickers |
| 7 | [`miro/product-pitch.md`](miro/product-pitch.md) | Product context / copy source |

## 3. Implement in this repo — step by step

### Step 1 — Apply the brand theme

1. Copy `design/brand/theme.css` → `src/styles/theme.css` (it overrides `src/styles/tokens.css` via unlayered declarations).
2. Update the `fonts` array in `astro.config.mjs`:
   - `--font-heading` / `--font-body`: **Poppins** (body) and **Josefin Sans** (headings — `theme.css` sets `--font-heading: "Josefin Sans", var(--font-body)`).
   - keep `--font-mono`: **JetBrains Mono** (already loaded).
   - The current config loads `Inter` for `--font-body`; replace/add the fonts.
3. The theme switcher already exists in `src/layouts/Base.astro` (`light` / `dark` / `system`, cookie + `:root.light` / `:root.dark`). Brand default is **dark** (dark blue `#1c1b40`); light mode is for public info (teal `#34dca2`). Keep `light-dark()` tokens intact.

### Step 2 — Layout, navigation, footer (per Miro)

Current `Base.astro` is a top nav + footer. Planned (see `SITE-STRUCTURE.md` §3):

- **Left sidebar navigation**, collapsible to a thin icon-only rail (must not disappear completely).
- **Top-left:** only the JurisDATA horizontal logo.
- **Footer:** Terms and conditions, Privacy, API documentation, Guides, FAQs, About, social links, Fun (snake game).
- **Legaton page:** no footer menu; has a light/dark mode switch.
- **Theme:** dark mode = private info (dark blue), light mode = public info (teal); purple `#5a42a3` for highlights/logo/accents.
- Reuse the existing EmDash menu (`menu?.items` in `Base.astro`, managed in Admin → Menus) or replace with the planned structure.

### Step 3 — Build only the 21 chosen pages

Do **not** create pages outside this list. Suggested routes are proposals — keep existing repo routes where they already fit (`/posts`, `/pages/[slug]`, `/products/[slug]`).

| # | Page (Miro name) | Page doc | Suggested route | Notes from Miro |
|---|---|---|---|---|
| 1 | Home / Home Privacy | [`pages/home/`](pages/home/) | `/` | Replace current home; dashboard style; 15 fix notes |
| 2 | Legaton (AI Agent Command) | [`pages/legaton/`](pages/legaton/) | `/legaton` | No footer menu; light mode variant |
| 3 | Skills (grouped by categories) | [`pages/skills/`](pages/skills/) | `/skills` | Skill cards grouped by domain |
| 4 | Skill category page | [`pages/categoria-skill/`](pages/categoria-skill/) | `/skills/[slug]` | Category + skills + detail; links to API Docs / FAQs / Guides |
| 5 | Blogs / Intelligence feed | [`pages/blogs/`](pages/blogs/) | `/intelligence` | Search + category dropdown |
| 6 | Blog categories | [`pages/categorias/`](pages/categorias/) | `/intelligence/categories` | — |
| 7 | Blog post | [`pages/blog-post/`](pages/blog-post/) | `/intelligence/[slug]` | — |
| 8 | Monitoreo (news) | [`pages/monitoreo/`](pages/monitoreo/) | `/monitoring` | Search + date/category filter; 4 fix notes |
| 9 | News page | [`pages/noticia/`](pages/noticia/) | `/monitoring/[slug]` | — |
| 10 | Cine | [`pages/cine/`](pages/cine/) | `/cine` | — |
| 11 | Cinema post | [`pages/post-cine/`](pages/post-cine/) | `/cine/[slug]` | — |
| 12 | Marketplace (Tienda) | [`pages/marketplace/`](pages/marketplace/) | `/marketplace` | No hero image; latest/popular docs; search + category filter |
| 13 | Product page | [`pages/producto/`](pages/producto/) | `/marketplace/[slug]` (or existing `/products/[slug]`) | — |
| 14 | FAQ | [`pages/faq/`](pages/faq/) | `/faq` | Search box |
| 15 | Terms and conditions (TYCO) | [`pages/terms/`](pages/terms/) | `/terms` | Footer link |
| 16 | Privacy | [`pages/privacy/`](pages/privacy/) | `/privacy` | Footer link |
| 17 | System truth / Home Transparency | [`pages/system-truth/`](pages/system-truth/) | `/transparency` | Footer link |
| 18 | Fun (snake terminal) | [`pages/fun/`](pages/fun/) | `/fun` | Snake game |
| 19 | Guías (+ How-Tos) | [`pages/guias/`](pages/guias/) | `/guides` | Search box |
| 20 | API documentation | [`pages/api-docs/`](pages/api-docs/) | `/api-docs` | — |
| 21 | About | [`pages/about/`](pages/about/) | `/about` | No Miro mockup; design = last Stitch draft |

**Ignore:** the 3 unlabeled Miro images at the bottom of the board (not pages), Stitch-only screens (Login/Signup, Operator Dashboard, Skill Details, Protocol Detail, old iterations), `Silk`/`Lumina` design systems.

Content strategy: EmDash already provides `posts`, `pages`, `products` collections (Admin → Content) and Astro pages (`src/pages/posts`, `pages/[slug]`, `products/[slug]`, `category/[slug]`, `tag/[slug]`, `search`). Build the marketing/static pages above as Astro routes; use EmDash collections for repeatable content (blog posts/news/products/guides) or model static pages as EmDash Pages — keep the 21-page inventory as the scope.

### Step 4 — Per-page workflow

1. Open `design/pages/<slug>/DESIGN.md`:
   - Miro image resource ID + canvas coordinates/size (view/download from the board),
   - **fix comments** (must-have changes),
   - mapped Stitch screen + prompt.
2. Open `index.html` in a browser to see the Stitch reference layout (needs internet: Tailwind CDN + Google Fonts).
3. Port the layout/structure into `.astro` components using the site's tokens (`brand/theme.css`) and Astro components (`src/components/`, `src/layouts/Base.astro`). Do not ship the Tailwind CDN script or Material Symbols dependency; use the site's CSS system or add a build-time Tailwind if the team decides.
4. Apply Miro fix comments on top of the Stitch layout. Key examples:
   - **Home:** nav collapses to thin icon rail; columns `SKILLS / NOTICIAS / FORO`; headline "Laboratorio de Ingeniería Legal"; hero copy; CTAs `[ VER SKILLS DE COMPLIANCE ]` / `[ CONOCE NUESTRA MISIÓN ]`; heatmap grid, radar chart, skill onboarding flow, skill execution diagram, 4 compliance fronts.
   - **Monitoreo:** "Última noticia", alert line "Algo pasó que probablemente te afecta a TI…", filter by sector list, stacked short-lines column idea.
5. Keep copy in Spanish where the page content is Spanish (Miro copy is Spanish); use strings from `brand/tokens.json` → `copy` and `pages/*/DESIGN.md`.

### Step 5 — Validate before handing back

- [ ] `brand/theme.css` applied; `Josefin Sans`, `Poppins`, `JetBrains Mono` loaded; dark default + light mode working.
- [ ] Left sidebar nav (collapsible to icon rail), logo-only top-left, footer links per rules, Legaton without footer.
- [ ] Exactly the 21 pages exist; no unchosen pages created.
- [ ] All Miro fix comments resolved (Home 15, Monitoreo 4, general tasks in `miro/pages.json`).
- [ ] Search/filters: Blogs search + category dropdown; Monitoreo search + date/category; FAQ & Guides search; Marketplace search + category filter.
- [ ] Responsive: desktop 12-col / mobile 4-col; headline-lg-mobile 28px/36px.
- [ ] `npm run build` and `npm run typecheck` pass.

## 4. Getting the Miro mockup images

- Open the [Miro board](https://miro.com/app/board/uXjVHByuwX8=/); page images are in the three columns (lane 1: x≈8.6k–9.4k, lane 2: x≈10.3k–11.2k, lane 3: x≈12.6k–12.9k; Home cluster at x≈6.2k–7.4k).
- Right-click image → **Download**. Put files in `design/miro/images/<slug>.<ext>` to keep them with the docs (optional but useful for the team).
- Each `pages/<slug>/DESIGN.md` lists the image resource ID and label to match the right mockup.
- If Miro API access is preferred, a Miro OAuth token would let the owner pull originals via `GET https://api.miro.com/v2/boards/{board_id}/items/{item_id}`.

## 5. Known caveats

- Stitch HTML ≠ final: Miro comments (especially Home and Monitoreo) are newer than every Stitch export.
- About has no Miro mockup — it uses the last Stitch About draft (`About — Neural Command Center (Enhanced)`); treat it as a design reference, not a finalized layout.
- Stitch screens use `Plus Jakarta Sans`; final brand typography is `Josefin Sans` (headings) + `Poppins` (body) + `JetBrains Mono` (code/meta).
- Miro fix notes are in Spanish; `miro/pages.json` has the full text; `miro/board-outline.txt` has all board text for context.
- Accessibility & contrast: `brand/theme.css` is a first pass from the palette — adjust if contrast fails in a real check.
