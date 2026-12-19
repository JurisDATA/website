# Stitch extraction — JurisDATA

Project: **Galactic Privacy Legal Hub** — `https://stitch.google.com/projects/8177823146573612939` (Google Stitch).

Only the design system and screens that correspond to the **pages chosen in Miro** are kept here. The chosen page HTML/CSS lives in [`../pages/<slug>/`](../pages/).

## What is here

| Path | Contents |
|---|---|
| `design-systems/Silk-Dark.md` | The chosen Stitch `DESIGN.md` (the one used by the final screens): YAML tokens (colors, typography, rounded, spacing) + Brand & Style / Colors / Typography / Layout / Elevation / Shapes / Components |
| `screens.json` | Chosen screens only (21 — includes About, last Stitch draft): `page`, `screen_id`, `title`, `generator`, `design_system`, `prompt`, paths to `index.html` / `styles.css` / `tailwind.config.js` |
| `sessions.md` / `sessions.json` | Project chat history: 22 prompts + assistant summaries + suggestions (site requirements, page requests, footer/nav rules, light-mode requests) |

## How the chosen pages were exported

For each chosen page (`../pages/<slug>/`):

- `index.html` — original Stitch export (Tailwind CDN markup + fonts).
- `styles.css` — inline `<style>` blocks extracted from that HTML.
- `tailwind.config.js` — theme (`tailwind.config = { ... }`: colors, fonts) extracted from the export's `tailwind-config` script.

## What was excluded (not chosen in Miro)

- Stitch-only pages: Login/Signup, Operator Dashboard, Protocol Detail, Skill Details, old duplicates/iterations, etc. (About is included: the last About draft is the design for the Miro-planned About page.)
- Unchosen design systems: `Silk` (early light neomorphic) and `Lumina Tactile` (unused light).
- Asset/research files: Web Assets.md, app icons, manifest.json, extracted skills.sh text.
- Screenshot thumbnails (signed Google URLs).

## Notes

- Stitch has one `DESIGN.md` per **design system** (`Silk Dark`), not one per screen via API. Per-page `DESIGN.md` files in `../pages/` were assembled from the Miro final page + fix comments + mapped Stitch screen.
- Stitch exports are older than the Miro final fixes: the Miro board is the source of truth.
- Captured from Stitch's internal RPC (`batchexecute`: `ErneX`, `f6CJY`, `dNS8Mc`, `UiiVCf`, `zOzVec`) using the logged-in browser session.
