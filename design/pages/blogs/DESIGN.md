# Blogs / Intelligence feed — DESIGN.md

- **Brand:** JurisDATA — Galactic / Cyber-Legal, dark mode based on dark blue (`../../brand/DESIGN.md`)
- **Site structure:** see [`../../SITE-STRUCTURE.md`](../../SITE-STRUCTURE.md)
- **Miro board (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Blogs`
- **Miro final image:** resource `3458764518122848574` (widget `3458764680197739778`, canvas 8967,-1134, 1503×1600)
- **Mockup file (in this repo):** [`blogs.png`](../../miro/images/blogs.png)

## Implemented design state (owner-approved Dec 2026: design PR #17 — current)

- **Listing:** `/posts` keeps the three terminal monitors (`MONITOR_01`–`MONITOR_03`), the GET search + category filter bar, and a responsive grid of compact `.jd-brief` cards: solid `--color-surface`, 1px neutral hairline, 64px square thumbnail beside text, muted mono date, 2-line title clamp, 1-line excerpt clamp, no footer divider, teal `Leer análisis →`. Home shows the latest 3 cards in the same style.
- **Terminal cards:** neutral 1px border and compact padding; teal `>` prompt and links carry the accent (no left edge bar).
- **Guardrails:** teal is an interaction/state accent only in both modes (no container edges, accent bars or pill tints); containers use neutral hairlines and surface steps; lilac identity only in dark; no amber; no gradients, no green surface backgrounds/shadows/glows; light-mode danger uses brand purple; verified responsive from 320px through iPhone Pro Max widths and landscape.

- **See also:** `brand/DESIGN.md` §11, `SITE-STRUCTURE.md` §3.1.

## Fix comments from Miro

- None attached to this page on the board.

## Stitch export (implementation reference)

- **Screen:** Intelligence — Filtered Feed (`a36bc36256ae4145a4dcc65621380c3a`), generator `polish_edit_theme_agent`, design system `Silk Dark`
- **HTML:** [`index.html`](index.html) — Stitch export, Tailwind CDN classes
- **CSS:** [`styles.css`](styles.css) — inline CSS extracted from the export
- **Tailwind theme:** [`tailwind.config.js`](tailwind.config.js) — color/typography theme extracted from the export
- **Stitch prompt:** Add a high-tech search input and a category dropdown filter (e.g., 'All Intelligence', 'Regulation', 'AI Ethics', 'Data Privacy') above the blog grid. Maintain the dark hacker aesthetic with monospace fonts and glow effects. Keep the 6-card grid and the 3 terminal monitors at the bottom.

> The Miro board is the final source of truth. Stitch HTML/CSS is an earlier implementation reference and may not include the latest Miro fix comments.
