# JurisDATA — Design & Brand Handoff

Extracted for brand **JurisDATA** (Galactic / Cyber-Legal, dark mode based on dark blue), limited to the **pages chosen in Miro**.

- **Miro (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — final page designs + fix comments, final palette, typography and sitemap.
- **Stitch (system + HTML/CSS):** [Galactic Privacy Legal Hub](https://stitch.google.com/projects/8177823146573612939) — `Silk Dark` design system and the chosen page exports.

## Contents

| Path | What it is |
|---|---|
| [`IMPLEMENTATION.md`](IMPLEMENTATION.md) | **Start here (developer):** what's ready, source-of-truth order, step-by-step build in this repo, 21-page scope, validation checklist |
| [`SITE-STRUCTURE.md`](SITE-STRUCTURE.md) | Website structure as planned in Miro: sitemap graph, page mapping, nav/footer/theme rules |
| [`brand/DESIGN.md`](brand/DESIGN.md) | Master brand + design system: palette, mode rule, typography, spacing, elevation, shapes, components, copy |
| [`brand/tokens.json`](brand/tokens.json) | Machine-readable tokens (brand palette, semantic light/dark, Silk Dark tokens, type scale, spacing, copy) |
| [`brand/theme.css`](brand/theme.css) | Ready-to-apply overrides for `src/styles/theme.css` |
| [`pages/`](pages/) | **21 chosen pages.** Each folder: `DESIGN.md`, `index.html`, `styles.css`, `tailwind.config.js` (About uses the last Stitch draft; no Miro mockup) |
| [`stitch/design-systems/Silk-Dark.md`](stitch/design-systems/Silk-Dark.md) | The chosen Stitch design system (`DESIGN.md` with YAML tokens + rules) |
| [`stitch/screens.json`](stitch/screens.json) | Chosen screens only: id, title, prompt, design system, HTML/CSS paths |
| [`stitch/sessions.md`](stitch/sessions.md) | Stitch session prompts + assistant summaries (design decisions history) |
| [`miro/images/`](miro/images/) | **Final Miro mockups (25 PNGs, original resolution):** `home-1..6.png` + one `<slug>.png` per page |
| [`miro/pages.json`](miro/pages.json) | Chosen Miro pages: mockup file paths, image resource IDs, fix comments, brand notes, palette, general tasks |
| [`miro/board-content.json`](miro/board-content.json) | Raw Miro board data: 353 widgets (texts, stickies, images, embeds, pitch, data table) |
| [`miro/board-outline.txt`](miro/board-outline.txt) | Readable outline of every text/sticky on the Miro board |
| [`miro/product-pitch.md`](miro/product-pitch.md) | Product pitch + vision from the board's structured document |

## How to use

1. Read `SITE-STRUCTURE.md` for the planned site and `brand/DESIGN.md` for the rules.
2. Copy `brand/theme.css` → `src/styles/theme.css` and load the fonts (`Josefin Sans`, `Poppins`, `JetBrains Mono`) in `astro.config.mjs`.
3. For each page, open `pages/<slug>/DESIGN.md`, use `index.html` + `styles.css` + `tailwind.config.js` as implementation reference, and the Miro image as the final visual reference.

## Scope decisions

- **Chosen pages = 21** (19 labeled pages from the Miro final columns + Home from the Miro center cluster + About from the last Stitch draft, since About is planned in the Miro sitemap with no Miro mockup). TYCO = T&C (Terms & Conditions). Unlabeled Miro concept images, other Stitch-only pages (Login/Signup, Operator Dashboard, Protocol Detail, ...) and Stitch-only design systems (`Silk`, `Lumina Tactile`) are excluded.
- The Stitch HTML exports are earlier than the Miro final fixes: combine both (Miro = final truth).
- Final Miro mockups are embedded in `miro/images/`; Stitch screenshots are not included.

## Useful extras beyond DESIGN.md

- Stitch HTML/CSS per chosen page — real markup + Tailwind theme to port components from.
- Per-screen prompts — what was asked for each screen (`stitch/screens.json`).
- Stitch sessions (`stitch/sessions.md`) — evolution and requested fixes.
- Miro fix comments (`miro/pages.json`) — Home charts/onboarding notes, news-feed notes, general tasks.
- Copy strings — `brand/tokens.json` → `copy`; product pitch — `miro/product-pitch.md`.
