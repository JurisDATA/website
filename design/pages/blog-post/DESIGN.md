# Blog post — DESIGN.md

- **Brand:** JurisDATA — Galactic / Cyber-Legal, dark mode based on dark blue (`../../brand/DESIGN.md`)
- **Site structure:** see [`../../SITE-STRUCTURE.md`](../../SITE-STRUCTURE.md)
- **Miro board (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Blog post`
- **Miro final image:** resource `3458764518122866445` (widget `3458764680198411547`, canvas 12639,-628, 714×1600)
- **Mockup file (in this repo):** [`blog-post.png`](../../miro/images/blog-post.png)

## Implemented cleanup (owner-approved Dec 2026: cleanup PR #11 — current)

- **Label:** user-facing wording uses **Blogs** where the handoff said Intelligence (breadcrumb `Blogs`, post navigation and related sections); canonical route remains `/posts/[slug]`. `Intelligence` persists only as the historical Stitch screen name and source notes.
- **Shell:** primary nav seed subset Home / Blogs / Guías; footer Términos / Privacidad / FAQ / Nosotros; topbar search box and admin button removed; global search disabled while there is no CMS menu entry point. Disabled sections never appear in search results or copy.
- **Live state:** seed/code cleanup is on PR #11; the production CMS content migration is pending owner approval, backup, and disposable-copy rehearsal.

## Fix comments from Miro (historical source)

- None attached to this page on the board.

## Stitch export (implementation reference)

- **Screen:** Intelligence — Post Detail (`b4b1deda89f44dd48a2bbf39130c9c74`), generator `polish_edit_theme_agent`, design system `Silk Dark`
- **HTML:** [`index.html`](index.html) — Stitch export, Tailwind CDN classes
- **CSS:** [`styles.css`](styles.css) — inline CSS extracted from the export
- **Tailwind theme:** [`tailwind.config.js`](tailwind.config.js) — color/typography theme extracted from the export
- **Stitch prompt:** A detailed blog post template for a "Classified Briefing" on the EU AI Act. Include a hero section with a subtitle 'Regulatory Update', metadata sidebars (Timestamp, Origin Node, Risk Level), a main reading area with terminal-style code snippets for legal extracts, and a 'Related Intelligence' footer. Maintain the immersive dark terminal aesthetic.

> The Miro board is the final source of truth. Stitch HTML/CSS is an earlier implementation reference and may not include the latest Miro fix comments.
