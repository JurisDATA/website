# Blogs feed — DESIGN.md

- **Brand:** JurisDATA — Galactic / Cyber-Legal, dark mode based on dark blue (`../../brand/DESIGN.md`)
- **Site structure:** see [`../../SITE-STRUCTURE.md`](../../SITE-STRUCTURE.md)
- **Miro board (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Blogs`
- **Miro final image:** resource `3458764518122848574` (widget `3458764680197739778`, canvas 8967,-1134, 1503×1600)
- **Mockup file (in this repo):** [`blogs.png`](../../miro/images/blogs.png)

## Implemented state (owner-approved Dec 2026: cleanup PR #11 + design PR #17 — current)

- **Label:** user-facing name is **Blogs** everywhere (primary nav, home section `FORO`/`Blogs`, listing title `Blogs`/`BLOGS // ANÁLISIS`, breadcrumbs, category/tag, search, 404, monitoring). "Intelligence" remains only in historical Stitch screen names/source notes; internal menu compatibility maps `/posts` and `Intelligence` to `Blogs`.
- **Routes:** canonical URLs stay `/posts`, `/posts/[slug]`, `/category`, `/category/[slug]`, `/tag/[slug]`.
- **Listing:** `/posts` keeps the three terminal monitors (`MONITOR_01`–`MONITOR_03 // ÚLTIMAS PUBLICACIONES`), the GET search + category filter bar, and a responsive grid of compact `.jd-brief` cards: solid `--color-surface`, 3px left green accent, 64px square thumbnail beside text, mono date, 2-line title clamp, 1-line excerpt clamp, `Leer análisis →`. Home shows the latest 3 cards in the same style.
- **Search:** the global topbar search box was removed for now; the page-level search/category filter on `/posts` remains.
- **Guardrails:** no gradients, no green surface backgrounds/shadows/glows; light-mode danger uses brand purple; verified responsive from 320px through iPhone Pro Max widths and landscape.
- **See also:** `brand/DESIGN.md` §11, `SITE-STRUCTURE.md` §3.1.

## Fix comments from Miro (historical source)

- None attached to this page on the board.

## Stitch export (implementation reference)

- **Screen:** Intelligence — Filtered Feed (`a36bc36256ae4145a4dcc65621380c3a`), generator `polish_edit_theme_agent`, design system `Silk Dark`
- **HTML:** [`index.html`](index.html) — Stitch export, Tailwind CDN classes
- **CSS:** [`styles.css`](styles.css) — inline CSS extracted from the export
- **Tailwind theme:** [`tailwind.config.js`](tailwind.config.js) — color/typography theme extracted from the export
- **Stitch prompt:** Add a high-tech search input and a category dropdown filter (e.g., 'All Intelligence', 'Regulation', 'AI Ethics', 'Data Privacy') above the blog grid. Maintain the dark hacker aesthetic with monospace fonts and glow effects. Keep the 6-card grid and the 3 terminal monitors at the bottom.

> The Miro board is the final source of truth. Stitch HTML/CSS is an earlier implementation reference and may not include the latest Miro fix comments.
