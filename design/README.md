# JurisDATA — Design & Brand Handoff

Everything extracted from the two working sources for brand **JurisDATA**:

- **Miro (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — final page designs + fix comments, final palette and typography.
- **Stitch (system + explorations):** [Galactic Privacy Legal Hub](https://stitch.google.com/projects/8177823146573612939) — `Silk Dark` design system and 44 exported page files (HTML/MD/JSON).

## Contents

| Path | What it is |
|---|---|
| [`brand/DESIGN.md`](brand/DESIGN.md) | Master brand + design system: palette, mode rule, typography, spacing, elevation, shapes, components, copy |
| [`brand/tokens.json`](brand/tokens.json) | Machine-readable tokens (brand palette, semantic light/dark, Silk Dark M3 tokens, type scale, spacing, copy) |
| [`brand/theme.css`](brand/theme.css) | Ready-to-apply overrides for this site's `src/styles/theme.css` |
| [`pages/README.md`](pages/README.md) | Page inventory: 22 final Miro pages, fix comments, mapped Stitch screens |
| [`pages/*.md`](pages/) | One `DESIGN.md` per final page (Miro image ref + fix comments + Stitch sources) |
| [`stitch/design-systems/`](stitch/design-systems/) | Stitch DESIGN.md files: `Silk-Dark.md` (used by 39 screens), `Silk.md`, `Lumina-Tactile.md` |
| [`stitch/html/`](stitch/html/) | 44 screen exports from Stitch (41 HTML + Web Assets.md + extracted skills.sh text + manifest.json) |
| [`stitch/screens.json`](stitch/screens.json) | All 53 Stitch project items: id, title, prompt, generator, design system, HTML file |
| [`stitch/sessions.md`](stitch/sessions.md) / `sessions.json` | 22 Stitch session prompts + assistant summaries (design decisions history) |
| [`miro/pages.json`](miro/pages.json) | Miro final page list, page image metadata, fix comments, brand notes, palette, general tasks |
| [`miro/board-content.json`](miro/board-content.json) | Raw Miro board data: 353 widgets (texts, stickies, images, embeds, product pitch, data table) |
| [`miro/board-outline.txt`](miro/board-outline.txt) | Readable outline of every text/sticky on the Miro board |
| [`miro/product-pitch.md`](miro/product-pitch.md) | Product pitch + vision pulled from the board's structured document |

## How to use

1. Read `brand/DESIGN.md` for the rules.
2. Copy `brand/theme.css` → `src/styles/theme.css` and load the fonts (`Josefin Sans`, `Poppins`, `JetBrains Mono`) in `astro.config.mjs`.
3. For a page, open `pages/<slug>.md` and the related HTML in `stitch/html/`; use the Miro image as the visual reference.

## Useful extras beyond DESIGN.md

- **Stitch screen HTML** — real markup/Tailwind output per page to port components from.
- **Per-screen prompts** (`stitch/screens.json`) — what was asked for each screen, useful for regenerating variants.
- **Stitch sessions** (`stitch/sessions.md`) — evolution history and fixes requested directly in Stitch.
- **Miro fix comments** (`miro/pages.json`) — the review notes from the final board, including Home charts/onboarding ideas and the news feed notes.
- **Brand lockup / headlines** — copy strings extracted from Miro (`brand/tokens.json` → `copy`).
- **Product pitch + roadmap** — `miro/product-pitch.md`; Miro data table schema: `pic / Hito`, `Inicio`, `Sprint`, `Entregable Principal`, `Fin`.

## Gaps

- Miro page images are referenced by resource ID, not embedded (Miro canvas images were not downloadable via API). Download from the board if binary copies are needed.
- Stitch screenshots (landing thumbnails) were not included; the HTML exports are the source.
- Stitch generates one `DESIGN.md` per **design system** (`Silk Dark`), not one per page; the per-page files here combine Miro final + Stitch references.
