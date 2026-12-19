# JurisDATA — Website structure (as planned in Miro)

Source: Miro board [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/), diagram **"Mapa del sitio"** (`x≈4537–5657, y≈-2934…-1655`) plus the final page columns and the Stitch session notes.

> Miro node **TYCO = T&C (Terms & Conditions)**, confirmed. **About** is in the Miro sitemap but has no final Miro mockup; its design comes from the last Stitch About draft (`About — Neural Command Center (Enhanced)`).

## 1. Sitemap graph (Miro connectors)

```mermaid
graph LR
  Home["Home Privacy (root · Home)"]
  Home --> Legaton
  Home --> Skills
  Home --> Cine
  Home --> Monitoreo
  Home --> About
  Home --> Blog
  Home --> TYCO
  Home --> Privacy
  Home --> FAQs
  Home --> APIDocs["API Docs"]
  Home --> Guides
  Home --> Tienda
  Home --> fun
  Home --> HomeTransparency["Home Transparency"]

  Skills --> Hub["Hub de categorías"]
  Hub --> SkillCat["Skills de la categoría"]
  SkillCat --> APIDocs
  SkillCat --> FAQs
  SkillCat --> Guides

  Cine --> CinePost["Página blog peli"]
  Monitoreo --> NewsPage["Página noticia"]
  Blog --> BlogCats["Página de categorías"]
  BlogCats --> BlogPost["Blogs post"]
  Tienda --> ProductPage["Página de producto"]
  fun --> Snake["snake (terminal)"]
```

Exact edges from the board:

| From | To |
|---|---|
| Home Privacy | Legaton, Skills, Cine, Monitoreo, About, Blog, TYCO, Privacy, FAQs, API Docs, Guides, Tienda, fun, Home Transparency |
| Skills | Hub de categorías |
| Hub de categorías | Skills de la categoría |
| Skills de la categoría | API Docs, FAQs, Guides |
| Cine | Página blog peli |
| Monitoreo | Página noticia |
| Blog | Página de categorías |
| Página de categorías | Blogs post |
| Tienda | Página de producto |
| fun | snake (terminal) |

## 2. Pages: Miro name → final design → repo doc

Final page images are in the Miro columns; the **Home** design is the center cluster (`Home` label, 6 images + fix comments).

| Section / Miro node | Final page label in Miro | Page doc (`design/pages/`) | Notes |
|---|---|---|---|
| Home Privacy (root) | Home (center cluster) | [`home/`](pages/home/) | Dashboard-style home; 15 fix notes |
| Legaton | Legaton | [`legaton/`](pages/legaton/) | AI agent command page; light mode variant + no footer menu |
| Skills | Skills (agrupadas en categorías) | [`skills/`](pages/skills/) | Skills grouped by domain/category |
| Hub de categorías → Skills de la categoría | Página de la categoría con las skills que tiene y su detalle | [`categoria-skill/`](pages/categoria-skill/) | Category page with skills + detail; links to API Docs, FAQs, Guides |
| Cine | Cine | [`cine/`](pages/cine/) | Cinema section |
| Página blog peli | Página post cine | [`post-cine/`](pages/post-cine/) | Cinema post |
| Monitoreo | Monitoreo (noticias) | [`monitoreo/`](pages/monitoreo/) | News monitoring; 4 fix notes |
| Página noticia | Página de noticias / Descripción de la noticia | [`noticia/`](pages/noticia/) | News post |
| Blog | Blogs | [`blogs/`](pages/blogs/) | Intelligence feed (search + category filter) |
| Página de categorías | Página de categorías | [`categorias/`](pages/categorias/) | Blog categories |
| Blogs post | Blog post | [`blog-post/`](pages/blog-post/) | Blog post detail |
| Tienda | Marketplace | [`marketplace/`](pages/marketplace/) | Storefront for documents/skills |
| Página de producto | Página de producto | [`producto/`](pages/producto/) | Product/document detail |
| FAQ / FAQs | FAQ | [`faq/`](pages/faq/) | Search box |
| TYCO (T&C) | Terms and conditions | [`terms/`](pages/terms/) | TYCO = Terms & Conditions; in final Miro column + footer |
| Privacy | Privacy | [`privacy/`](pages/privacy/) | In final Miro column + footer |
| Home Transparency | System truth | [`system-truth/`](pages/system-truth/) | Transparency portal |
| fun → snake (terminal) | Fun | [`fun/`](pages/fun/) | Snake terminal game |
| Guides | Guías (+ How To's) | [`guias/`](pages/guias/) | Search box |
| API Docs | Documentación API | [`api-docs/`](pages/api-docs/) | API reference |
| About | — (no final Miro mockup) | [`about/`](pages/about/) | Planned in Miro sitemap; design = last Stitch About draft (`About — Neural Command Center (Enhanced)`) |

### Not in the chosen set

- Unlabeled concept images at the bottom of the Miro columns were excluded.

## 3. Global layout and navigation rules

From Miro comments and Stitch session prompts:

- **Left navigation menu** is the main navigation (Miro Home + session 11). It can collapse into a **thin rail with icons only** — it must not disappear completely (Miro Home fix note).
- **Top-left:** only the **JurisDATA horizontal logo** (session 9).
- **Footer links:** Terms and conditions, Privacy, API documentation, Guides, FAQs, About, social networks, and **Fun** (snake game) (session 15). The **Legaton page has no footer menu** (sessions 19–21).
- **Theme switch:** dark mode ↔ light mode. Dark mode = private information (base `#1c1b40`), light mode = public information (teal `#34dca2`). Legaton page has a light mode variant (sessions 18, 20, 21).
- **Home:** dashboard-style with left nav; columns **SKILLS / NOTICIAS / FORO**; headline **"Laboratorio de Ingeniería Legal"**; hero copy + CTAs; data visuals (heatmap grid, radar chart, skill onboarding flow, skill execution diagram, 4 compliance fronts) — see [`pages/home/DESIGN.md`](pages/home/DESIGN.md).
- **Search / filters by page** (Stitch sessions 12–14):
  - Blogs/Intelligence: search box + dropdown filter by category.
  - Monitoreo: search box + filter by date and/or category.
  - FAQs and Guides: search box.
  - Marketplace: no hero image; popular/latest documents, document categories, search box + category filter.
  - Skills: same-size/shape skill cards grouped in categories (reference: skills.sh/topic).
- **Positioning:** AI skills + content about AI/privacy/regulation, not legal counsel (session 1).

## 4. Page detail docs

Chosen pages: **21** (19 labeled pages from the Miro final columns + Home from the Miro center cluster + About from Stitch). Each folder has:

- `DESIGN.md` — Miro final image reference, fix comments, Stitch HTML/CSS source and prompt.
- Mockup PNG — final Miro image in [`../miro/images/`](../miro/images/) (`<slug>.png`; Home: `home-1.png` … `home-6.png`; none for About).
- `index.html` — Stitch export (Tailwind CDN markup).
- `styles.css` — inline CSS extracted from the export.
- `tailwind.config.js` — theme (colors, fonts) extracted from the export.
