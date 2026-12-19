# News page / News detail — DESIGN.md

- **Brand:** JurisDATA — Galactic / Cyber-Legal, dark mode based on dark blue (`../../brand/DESIGN.md`)
- **Site structure:** see [`../../SITE-STRUCTURE.md`](../../SITE-STRUCTURE.md)
- **Miro board (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Pagina de noticias / Descripcion de la noticia`
- **Miro final image:** resource `3458764518122850490` (widget `3458764680197695676`, canvas 11120,792, 1091×1600)
- **Mockup file (in this repo):** [`noticia.png`](../../miro/images/noticia.png)

## Fix comments from Miro

- None attached to this page on the board.

## Stitch export (implementation reference)

- **Screen:** News — EU AI Act Intelligence Report (`dbfc60e5f9b64a3893c6023dd41b426e`), generator `polish_edit_theme_agent`, design system `Silk Dark`
- **HTML:** [`index.html`](index.html) — Stitch export, Tailwind CDN classes
- **CSS:** [`styles.css`](styles.css) — inline CSS extracted from the export
- **Tailwind theme:** [`tailwind.config.js`](tailwind.config.js) — color/typography theme extracted from the export
- **Stitch prompt:** A high-fidelity news article page for JurisDATA. Title: "EU AI Act: The Enforcement Era Begins". The layout should look like a "Technical Briefing" or "Intelligence Report". Include: - A header with "CLASSIFIED" or "INTERNAL USE ONLY" tags. - A main content area with a mix of text, terminal-style law snippets, and a "Risk Level: HIGH" meter. - A sidebar with "Metadata" (Published date, Author node, Compliance tags) and "Related Intelligence". - Use the JurisDATA logo ({{DATA:IMAGE:IMAGE_5}}) in the branding. - Aesthetic: Monospace headers, subtle grid backgrounds, and vibrant teal/purple highl…

> The Miro board is the final source of truth. Stitch HTML/CSS is an earlier implementation reference and may not include the latest Miro fix comments.
