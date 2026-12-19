# Miro extraction — Transformacion del derecho

Board: **Transformacion del derecho** — `https://miro.com/app/board/uXjVHByuwX8=/` (owner: Alicia Betancourt).

This is the final version of the JurisDATA pages with fix comments (sticky notes) on the board.

## What is here

| File | Contents |
|---|---|
| `pages.json` | Structured extraction: 22 final page images (resource ID, widget ID, canvas position/size), attached fix comments, brand notes, palette stickers, general tasks |
| `board-content.json` | Raw board content API response: 353 widgets — `sticker` 181, `text` 66, `line` 55, `image` 31, `embed` 9, `shape` 9, `structured_document` 1, `data_table_widget` 1 |
| `board-outline.txt` | Plain-text outline of the board (readable via Miro accessibility layer, 17k chars) |
| `product-pitch.md` | Product pitch / vision text from the board's structured document ("3. Pitch de Presentación", "2. Visión de Producto & Goal Final", etc.) |

## Final pages in the board

See [`../pages/README.md`](../pages/README.md) and `pages.json`. Key page lanes:

- **Lane 1 (x≈8.6k–9.4k):** Legaton (Home), Skills, Blogs, Monitoreo (noticias), Cine, Marketplace, FAQ, Terms and conditions, System truth, Privacy, Fun.
- **Lane 2 (x≈10.3k–11.2k):** página de categoría con skills, página de categorías, página de noticias/descripción, página post cine, página de producto.
- **Lane 3 (x≈12.6k–12.9k):** Guías (+ How-To's), Documentación API, Blog post.
- **Center (x≈6.2k–7.4k):** Home design explorations + comments (nav-bar behavior, section columns, headline, hero copy, CTAs, heatmap/radar/onboarding/diagram ideas).
- **Left side of board:** product vision, research, roadmap, pricing, privacy notes, sitemap (`Mapa del sitio`).

## Fix comments captured

- **Home:** 15 notes (headline, hero copy, nav-bar collapse behavior, SKILLS/NOTICIAS/FORO columns, CTAs, heatmap grid, radar chart, skill onboarding steps, skill execution diagram, 4 compliance fronts).
- **Monitoreo (noticias):** 4 notes ("Última noticia", "Algo pasó que probablemente te afecta a TI…", filter by sector list, stacked-lines column idea).
- **General tasks:** "Revisar home y Noticias", "Revisar fotomultas cuando esten los clusters…", "Revisar si hay algun valor para las fotomultas".

## Brand parameters found on the board

- Palette stickers: `#1c1b40` Azul oscuro, `#5a42a3` Morado principal, `#baaee9` Lila, `#34dca2` Verde azul, `#f1f2f4` Gris claro, `#e4e4f2` Lila ultra claro.
- Typography: `Títulos: Josefine` (Josefin Sans), `Texto general: Poppins`.
- Rule: "Light mode -> info publica (verde azul) / Dark mode -> info privada (azul oscura) / Morado para resaltar, logo y toques coquetos".

## Data table widget

Table key `uXjVH043QKE=`, view `Table view`. Fields: `pic / Hito` (title), `Inicio`, `Sprint`, `Entregable Principal`, `Fin`. Record rows were not exposed by a reachable HTTP endpoint (loaded over Miro's realtime channel); open the table widget on the board to read rows.

## Images

The 31 board images (final page mockups + logos + reference screenshots) render on Miro's canvas; resource IDs/positions are in `pages.json` and `board-content.json`. Original binaries were not downloaded (Miro has no session API endpoint for them). Right-click → Download on the board, or use `https://miro.com/api/v1/boards/uXjVHByuwX8%3D/content` while logged in.
