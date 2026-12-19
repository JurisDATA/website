# Stitch extraction — JurisDATA

Project: **Galactic Privacy Legal Hub** — `https://stitch.google.com/projects/8177823146573612939` (Google Stitch).

## What is here

### `design-systems/`

Stitch's `DESIGN.md` library used by the project (the "DESIGN.md" button on the canvas):

| File | Used by | Notes |
|---|---|---|
| `Silk-Dark.md` | 39 screens (the JurisDATA production look) | YAML frontmatter (colors, typography, rounded, spacing) + Brand & Style / Colors / Typography / Layout / Elevation / Shapes / Components |
| `Silk.md` | 6 early screens | Light neomorphic starting point |
| `Lumina-Tactile.md` + `Lumina-Tactile-brand.md` | experiment | Light tactile variant, not shipped |

`Silk Dark` is the canonical Stitch design system. Its palette is Material-3-role based (seed `#6366f1`); the **final brand palette** is the one from Miro (`../brand/DESIGN.md`).

### `html/` — 44 exported page files

- 41 HTML screens (rendered Tailwind-style output from Stitch, self-contained HTML).
- `Web-Assets-md-14096294.md` — app icon / PWA asset brief ("Web Assets").
- `Extracted-text-from-https-www-skills-sh-topic-ed483229.md` — reference research (skills.sh).
- `manifest-json-f655f081.json` — PWA manifest produced by Stitch.

### `screens.json`

All 53 project items: `id`, `title`, `generator`, `design_system`, `prompt`, `html_file` (relative to `html/`), `stitch_path`. Use it to trace a page HTML back to its prompt.

Generators seen: `figaro_agent` (first 5 pages), `polish_edit_theme_agent` (37 restyle/edit iterations), `interactive_ui_controller` (logo/icons), `extract_text_from_url`, `create_datastore_entry`, `UserUploadedDesignMd`.

### `sessions.md` / `sessions.json`

22 Stitch chat sessions captured from the project: user prompt + assistant summary + follow-up suggestions. Useful for the design rationale and iteration history (dark mode switch, filters, page requests, logo/footer rules, light-mode variants).

## Notes

- Stitch does **not** emit a per-page `DESIGN.md` through its API in this project; `DESIGN.md` is attached to the design system asset (`Silk Dark`). Per-page docs live in [`../pages/`](../pages/).
- Signed download URLs returned by Stitch expire; files are stored locally in `html/` instead.
- Source captures came from Stitch's internal RPC (`batchexecute`: `ErneX`, `f6CJY`, `dNS8Mc`, `UiiVCf`, `zOzVec`) using the logged-in browser session.
