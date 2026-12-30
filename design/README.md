# JurisDATA — Design & Brand Handoff

Extracted for brand **JurisDATA** (Galactic / Cyber-Legal, dark mode based on dark blue), limited to the **pages chosen in Miro**.

- **Miro (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — final page designs + fix comments, final palette, typography and sitemap.
- **Stitch (system + HTML/CSS):** [Galactic Privacy Legal Hub](https://stitch.google.com/projects/8177823146573612939) — `Silk Dark` design system and the chosen page exports.

## Contents

| Path | What it is |
|---|---|
| [`IMPLEMENTATION.md`](IMPLEMENTATION.md) | **Start here (design agent):** authoritative execution contract, binding planner decisions, delivery phases, and definition of done |
| [`agent/ROUTE-MATRIX.md`](agent/ROUTE-MATRIX.md) | All 21 templates mapped to canonical routes, repo files, content queries, and route-specific acceptance targets |
| [`agent/CONTENT-MODEL.md`](agent/CONTENT-MODEL.md) | Additive EmDash schema plan, fresh-seed fixtures, menus, generated types, and deployed-schema guardrails |
| [`agent/VERIFICATION.md`](agent/VERIFICATION.md) | Baseline comparison, fresh/existing-database tests, route checklist, accessibility/contrast findings, and delivery evidence |
| [`SITE-STRUCTURE.md`](SITE-STRUCTURE.md) | Website structure as planned in Miro: sitemap graph, page mapping, nav/footer/theme rules; **§3.1 records the current implemented cleanup state (PR #11)** |
| [`brand/DESIGN.md`](brand/DESIGN.md) | Master brand + design system: palette, mode rule, typography, spacing, elevation, shapes, components, copy; **§11 records owner-approved cleanup PR #11 decisions** |
| [`brand/tokens.json`](brand/tokens.json) | Machine-readable tokens (brand palette, semantic light/dark, Silk Dark tokens, type scale, spacing, current copy including newsletter CTA) |
| [`brand/theme.css`](brand/theme.css) | First-pass overrides for `src/styles/theme.css`; the semantic contrast corrections documented in `agent/VERIFICATION.md` are applied in the runtime `src/styles/theme.css` |
| [`pages/`](pages/) | **21 chosen pages.** Each folder: `DESIGN.md`, `index.html`, `styles.css`, `tailwind.config.js` (About uses the last Stitch draft; no Miro mockup) |
| [`stitch/design-systems/Silk-Dark.md`](stitch/design-systems/Silk-Dark.md) | The chosen Stitch design system (`DESIGN.md` with YAML tokens + rules) |
| [`stitch/screens.json`](stitch/screens.json) | Chosen screens only: id, title, prompt, design system, HTML/CSS paths |
| [`stitch/sessions.md`](stitch/sessions.md) | Stitch session prompts + assistant summaries (design decisions history) |
| [`miro/images/`](miro/images/) | **Final Miro mockups (25 PNGs):** six Home cluster images plus one per other Miro-designed page; About has none |
| [`miro/pages.json`](miro/pages.json) | Chosen Miro pages: mockup file paths, image resource IDs, fix comments, brand notes, palette, general tasks |
| [`miro/board-content.json`](miro/board-content.json) | Raw Miro board data: 353 widgets (texts, stickies, images, embeds, pitch, data table) |
| [`miro/board-outline.txt`](miro/board-outline.txt) | Readable outline of every text/sticky on the Miro board |
| [`miro/product-pitch.md`](miro/product-pitch.md) | Product pitch + vision from the board's structured document |

## How to use

1. Read `IMPLEMENTATION.md` first, then the three files in `agent/`. They resolve route, content-model, safety, and acceptance ambiguities in the raw handoff. **For current site behavior, read `brand/DESIGN.md` §11 and `SITE-STRUCTURE.md` §3.1 first; they record owner-approved cleanup PR #11 changes that supersede older handoff notes.**
2. Read `SITE-STRUCTURE.md` and `brand/DESIGN.md` for the planned information architecture and final brand rules (current implemented cleanup state is in `SITE-STRUCTURE.md` §3.1 and `brand/DESIGN.md` §11).
3. Use `brand/theme.css` as the starting point for `src/styles/theme.css` (semantic contrast corrections are already applied in the runtime `src/styles/theme.css`), and load `Josefin Sans`, `Poppins`, and `JetBrains Mono` through `astro.config.mjs` plus the font components in `Base.astro`.
4. For each route in `agent/ROUTE-MATRIX.md`, open `pages/<slug>/DESIGN.md` and its linked final PNG in `miro/images/`; use `index.html` + `styles.css` + `tailwind.config.js` as older implementation references and the PNG + Miro fix comments as the final visual direction. About uses its Stitch draft because it has no Miro PNG.
5. Prove completion with `agent/VERIFICATION.md`; do not mark routes complete from visual inspection alone.

## Scope decisions

- **Chosen pages = 21** (19 labeled pages from the Miro final columns + Home from the Miro center cluster + About from the last Stitch draft, since About is planned in the Miro sitemap with no Miro mockup). TYCO = T&C (Terms & Conditions).
- Unlabeled Miro concept images, Login/Signup, Operator Dashboard, old duplicate iterations, unselected Skill/Protocol detail screens, and the `Silk`/`Lumina Tactile` design systems are excluded. The mapped `pages/producto/` Protocol Detail design **is** included.
- The Stitch HTML exports are earlier than the Miro final fixes: combine both (Miro = final truth), with `IMPLEMENTATION.md` authoritative for execution decisions.
- Final Miro mockups are embedded in [`miro/images/`](miro/images/) (25 PNGs) and linked from each page doc; About has no Miro mockup. Some PNGs still contain placeholder branding, older copy, demo metrics, or inconsistent navigation shells; `IMPLEMENTATION.md` defines what wins. Stitch screenshots are not included. Record any remaining visual delta rather than inventing it.

## Useful extras beyond DESIGN.md

- Stitch HTML/CSS per chosen page — markup + Tailwind theme to port components from, not production code to ship.
- Per-screen prompts — what was asked for each screen (`stitch/screens.json`).
- Stitch sessions (`stitch/sessions.md`) — evolution and requested fixes.
- Miro fix comments (`miro/pages.json`) — Home charts/onboarding notes, news-feed notes, general tasks.
- Copy strings — `brand/tokens.json` → `copy`; product pitch — `miro/product-pitch.md`.
