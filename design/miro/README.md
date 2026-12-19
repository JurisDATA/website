# Miro extraction — Transformacion del derecho

Board: **Transformacion del derecho** — `https://miro.com/app/board/uXjVHByuwX8=/` (owner: Alicia Betancourt).

This is the final version of the JurisDATA pages with fix comments (sticky notes) on the board. The planned site structure is documented in [`../SITE-STRUCTURE.md`](../SITE-STRUCTURE.md).

## What is here

| File | Contents |
|---|---|
| `pages.json` | Chosen pages only (21, incl. About with no Miro mockup): `mockup_files` paths in `images/`, Miro image resource IDs, widget IDs, canvas positions/sizes, fix comments, Stitch screen mapping; plus brand notes, palette stickers and general tasks |
| `images/` | **Final Miro mockups:** 25 PNGs at original resolution (`home-1.png` … `home-6.png` + `<slug>.png` for the other 19 Miro pages) |
| `board-content.json` | Raw board content API response: 353 widgets — `sticker` 181, `text` 66, `line` 55, `image` 31, `embed` 9, `shape` 9, `structured_document` 1, `data_table_widget` 1 (includes the sitemap connectors used for `SITE-STRUCTURE.md`) |
| `board-outline.txt` | Plain-text outline of the board (Miro accessibility layer, ~17k chars) |
| `product-pitch.md` | Product pitch / vision text from the board's structured document |

## Chosen final pages (21)

See [`../pages/README.md`](../pages/README.md). Miro lanes:

- **Lane 1 (x≈8.6k–9.4k):** Legaton, Skills, Blogs, Monitoreo (noticias), Cine, Marketplace, FAQ, Terms and conditions, System truth, Privacy, Fun.
- **Lane 2 (x≈10.3k–11.2k):** página de categoría con skills, página de categorías, página de noticias/descripción, página post cine, página de producto.
- **Lane 3 (x≈12.6k–12.9k):** Guías (+ How-To's), Documentación API, Blog post.
- **Center (x≈6.2k–7.4k):** Home cluster — 6 images + 15 fix notes (nav-bar collapse, section columns SKILLS/NOTICIAS/FORO, headline, hero copy, CTAs, heatmap grid, radar chart, onboarding flow, skill execution diagram, 4 compliance fronts).
- **Sitemap only:** About (no Miro mockup; design from the last Stitch About draft). TYCO in the sitemap = T&C (Terms & Conditions).

Excluded: 3 unlabeled concept images at the bottom row (y≈16504–16559) and other non-chosen board content remains only in the raw `board-content.json` / `board-outline.txt`.

## Fix comments captured

- **Home:** 15 notes — see [`../pages/home/DESIGN.md`](../pages/home/DESIGN.md).
- **Monitoreo (noticias):** 4 notes — see [`../pages/monitoreo/DESIGN.md`](../pages/monitoreo/DESIGN.md).
- **General tasks:** "Revisar home y Noticias", "Revisar fotomultas cuando esten los clusters…", "Revisar si hay algun valor para las fotomultas" (`pages.json` → `general_tasks`).

## Brand parameters found on the board

- Palette stickers: `#1c1b40` Azul oscuro, `#5a42a3` Morado principal, `#baaee9` Lila, `#34dca2` Verde azul, `#f1f2f4` Gris claro, `#e4e4f2` Lila ultra claro.
- Typography: `Títulos: Josefine` (Josefin Sans), `Texto general: Poppins`.
- Rule: "Light mode -> info publica (verde azul) / Dark mode -> info privada (azul oscura) / Morado para resaltar, logo y toques coquetos".

## Sitemap diagram ("Mapa del sitio")

Captured from the board's `text` nodes + `line` connectors; the full graph and page mapping are in [`../SITE-STRUCTURE.md`](../SITE-STRUCTURE.md). Nodes: Home Privacy (root), Legaton, Skills → Hub de categorías → Skills de la categoría, Cine → Página blog peli, Monitoreo → Página noticia, About, Blog → Página de categorías → Blogs post, TYCO, Privacy, FAQs, API Docs, Guides, Tienda → Página de producto, fun → snake (terminal), Home Transparency.

## Data table widget

Table key `uXjVH043QKE=`, view `Table view`. Fields: `pic / Hito` (title), `Inicio`, `Sprint`, `Entregable Principal`, `Fin`. Rows were not reachable over HTTP (loaded via Miro's realtime channel); open the table on the board to read rows.

## Images

All 25 chosen page mockups are downloaded from Miro at original resolution into `images/` and linked in each `pages/<slug>/DESIGN.md` and `pages.json` → `mockup_files`:

- `home-1.png` … `home-6.png` — Home cluster (939×752, 604×385, 424×361, 452×431, 605×314, 374×363)
- `<slug>.png` — one per other chosen Miro page (e.g. `legaton.png` 1600×1360, `skills.png` 1511×1600, `blogs.png` 1503×1600, …)

Downloaded via Miro's right-click → Download on each focused image; dimensions match the board widget sizes in `pages.json`. About has no Miro mockup and no image.
