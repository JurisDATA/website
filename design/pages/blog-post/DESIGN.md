# Blog post — DESIGN.md

- **Brand:** JurisDATA — Galactic / Cyber-Legal, dark mode based on dark blue (`../../brand/DESIGN.md`)
- **Site structure:** see [`../../SITE-STRUCTURE.md`](../../SITE-STRUCTURE.md)
- **Miro board (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Blog post`
- **Miro final image:** resource `3458764518122866445` (widget `3458764680198411547`, canvas 12639,-628, 714×1600)
- **Mockup file (in this repo):** [`blog-post.png`](../../miro/images/blog-post.png)

## Implemented design state (owner-approved Dec 2026: design PR #17 — current)

- **Briefing panel:** the `.jd-brief` metadata sidebar (`BRIEFING`) is compacted to ~half height (solid brand surface, neutral 1px hairline, compact meta rows) while preserving published/updated dates, reading time, category and risk details.
- **Article header and visual guardrails:** 1px rule under the metadata row; no gradients, no green surface backgrounds/shadows; containers use solid surfaces with neutral hairlines; teal is an interaction/state accent only (links, buttons, focus, eyebrow dash, terminal prompts), never a container edge or bar; no amber; light-mode danger uses brand purple `#4a3585`; responsive verified at iPhone portrait/landscape widths.

- **See also:** `brand/DESIGN.md` §11, `SITE-STRUCTURE.md` §3.1.

## Fix comments from Miro

- None attached to this page on the board.

## Stitch export (implementation reference)

- **Screen:** Intelligence — Post Detail (`b4b1deda89f44dd48a2bbf39130c9c74`), generator `polish_edit_theme_agent`, design system `Silk Dark`
- **HTML:** [`index.html`](index.html) — Stitch export, Tailwind CDN classes
- **CSS:** [`styles.css`](styles.css) — inline CSS extracted from the export
- **Tailwind theme:** [`tailwind.config.js`](tailwind.config.js) — color/typography theme extracted from the export
- **Stitch prompt:** A detailed blog post template for a "Classified Briefing" on the EU AI Act. Include a hero section with a subtitle 'Regulatory Update', metadata sidebars (Timestamp, Origin Node, Risk Level), a main reading area with terminal-style code snippets for legal extracts, and a 'Related Intelligence' footer. Maintain the immersive dark terminal aesthetic.

> The Miro board is the final source of truth. Stitch HTML/CSS is an earlier implementation reference and may not include the latest Miro fix comments.
