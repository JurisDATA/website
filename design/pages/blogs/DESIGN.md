# Blogs feed — DESIGN.md

- **Brand:** JurisDATA — Galactic / Cyber-Legal, dark mode based on dark blue (`../../brand/DESIGN.md`)
- **Site structure:** see [`../../SITE-STRUCTURE.md`](../../SITE-STRUCTURE.md)
- **Miro board (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Blogs`
- **Miro final image:** resource `3458764518122848574` (widget `3458764680197739778`, canvas 8967,-1134, 1503×1600)
- **Mockup file (in this repo):** [`blogs.png`](../../miro/images/blogs.png)

## Implemented cleanup (owner-approved Dec 2026: cleanup PR #11 — current)

- **Label:** user-facing name is **Blogs** (primary nav, home module with `FORO` eyebrow and `Blogs` title, listing `Blogs` / `BLOGS // ANÁLISIS`, breadcrumbs, category/tag pages, search, 404). `Intelligence` remains only in historical Stitch screen names and source notes; internal menu compatibility maps `/posts` and `Intelligence` to `Blogs`.
- **Routes:** canonical URLs stay `/posts`, `/posts/[slug]`, `/category`, `/category/[slug]`, `/tag/[slug]`.
- **Search:** the global topbar search box and admin button were removed; the page-level GET search and category filter on `/posts` remain. Site search (`/search`) is disabled in `src/config/sections.ts` while there is no CMS menu entry point.
- **Home module:** the home page renders the Blogs section only when `isHomeModuleEnabled("blogs")` is true (mapped to the `posts` section).
- **Live state:** seed/code cleanup is on PR #11; the production CMS content migration is pending owner approval, backup, and disposable-copy rehearsal.

## Fix comments from Miro (historical source)

- None attached to this page on the board.

## Stitch export (implementation reference)

- **Screen:** Intelligence — Filtered Feed (`a36bc36256ae4145a4dcc65621380c3a`), generator `polish_edit_theme_agent`, design system `Silk Dark`
- **HTML:** [`index.html`](index.html) — Stitch export, Tailwind CDN classes
- **CSS:** [`styles.css`](styles.css) — inline CSS extracted from the export
- **Tailwind theme:** [`tailwind.config.js`](tailwind.config.js) — color/typography theme extracted from the export
- **Stitch prompt:** Add a high-tech search input and a category dropdown filter (e.g., 'All Intelligence', 'Regulation', 'AI Ethics', 'Data Privacy') above the blog grid. Maintain the dark hacker aesthetic with monospace fonts and glow effects. Keep the 6-card grid and the 3 terminal monitors at the bottom.

> The Miro board is the final source of truth. Stitch HTML/CSS is an earlier implementation reference and may not include the latest Miro fix comments.
