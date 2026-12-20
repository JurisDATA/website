# JurisDATA — Website structure (as planned in Miro)

Source: Miro board [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/), diagram **"Mapa del sitio"** (`x≈4537–5657, y≈-2934…-1655`) plus the final page columns and the Stitch session notes.

> Miro node **TYCO = T&C (Terms & Conditions)**, confirmed. **About** is in the Miro sitemap but has no final Miro mockup; its design comes from the last Stitch About draft (`About — Neural Command Center (Enhanced)`).
>
> **Status:** this page records the original Miro handoff plan. Current owner-approved site decisions (cleanup PR #11 + design PR #17, Dec 2026) are in §3.1 and `brand/DESIGN.md` §11; where the older handoff notes conflict with §3.1, the current state wins.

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
| Blog | Blogs | [`blogs/`](pages/blogs/) | Blogs feed (search + category filter; historically called Intelligence in handoff notes) |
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
| About (visible label **Nosotros**) | — (no final Miro mockup) | [`about/`](pages/about/) | Planned in Miro sitemap; route `/about`; design = last Stitch About draft; current visible label is Nosotros |

### Not in the chosen set

- Unlabeled concept images at the bottom of the Miro columns were excluded.

## 3. Global layout and navigation rules

### 3.1 Current implemented state (owner-approved Dec 2026: cleanup PR #11 + design PR #17)

- **Primary navigation** shows only **Home** (`/`), **Blogs** (`/posts`), and **Guías** (`/guides`). The left navigation is still the main navigation: it can collapse to a thin icon rail on desktop and becomes a drawer on narrow screens; the topbar on phones shows only the menu button + `JURISDATA` brand.
- **Hidden for now** even when a CMS menu still lists them (`HIDDEN_NAV_PATHS` in `Base.astro`): **Legaton** (`/legaton`), **Skills** (`/skills`), **Monitoreo** (`/monitoring`), **Cine** (`/cine`), **Marketplace** (`/marketplace`). Their route files remain available; only navigation visibility changes.
- **Naming:** user-facing **Intelligence** is replaced by **Blogs** everywhere (nav, home section, listing, breadcrumbs, category/tag, search, 404, monitoring); old CMS menu items pointing to `/posts` or labeled `Intelligence` render as `Blogs`. Canonical routes stay `/posts`, `/category`, `/tag`. **About** is labeled **Nosotros** (`/about` route unchanged).
- **Topbar:** global search box removed and Admin button hidden for now; `viewport-fit=cover` + safe-area insets enabled.
- **Footer:** minimalist. Left = brand logo + 32px favicon mark; right = **Términos, Privacidad, FAQ, Nosotros**; bottom = `©` and `Información legal técnica · No es asesoría jurídica`. Removed the footer widget text, RSS, Buscar, API Docs, Guías, Fun, Transparencia, long copyright line, and admin button. `HIDDEN_FOOTER_PATHS` in `Base.astro` filters older DB menus; Legaton still uses `footerMenu={false}`.
- **Favicon:** `public/favicon.svg` with fallback `<link rel="icon">` when no CMS favicon is set.
- **Home:** hero → **Blogs** section (`FORO` eyebrow, `Blogs` title, `Ver Blogs` link, latest 3 compact `.jd-brief` cards) → final newsletter CTA ("Recibe el brief legal para legal engineers" / "Suscribirme al boletín"). Removed `JURISDATA // PANEL`, `DATOS DEL SITIO`, `MÉTODO`, `COMPLIANCE`, and `MARKETPLACE` sections from Home; their routes/collections remain. See [`pages/home/DESIGN.md`](pages/home/DESIGN.md) and `brand/DESIGN.md` §11.
- **Theme and color:** dark mode is default (dark blue `#1c1b40`), light mode for public info; light mode uses brand green `#096a57` as accent and brand purple `#4a3585` for danger (no non-brand red). No gradients, no green surface backgrounds, no green shadows/glows; hero/CTA/cards use solid brand surfaces. See `brand/DESIGN.md` §1 and §11.
- **Responsive:** verified on iPhone SE 320×568 / 375×667, X/11 Pro 375×812, 14 390×844, 15 393×852, 11/XR 414×896, 15 Pro Max 430×932, and landscape 844×390; no horizontal overflow. Interactive controls ≥44px, form controls 16px at ≤1024px (no iOS zoom), drawer scroll lock/focus trap/Escape, safe-area padding, full-width mobile filters.
- **Positioning:** AI skills + content about AI/privacy/regulation, not legal counsel.

### 3.2 Miro handoff rules (historical)

From Miro comments and Stitch session prompts (superseded where §3.1 differs):

- **Left navigation menu** is the main navigation (Miro Home + session 11). It can collapse into a **thin rail with icons only** — it must not disappear completely (Miro Home fix note).
- **Top-left:** only the **JurisDATA horizontal logo** (session 9).
- **Footer links (handoff plan):** Terms and conditions, Privacy, API documentation, Guides, FAQs, About, social networks, and **Fun** (snake game) (session 15). The **Legaton page has no footer menu** (sessions 19–21).
- **Theme switch:** dark mode ↔ light mode. Dark mode = private information (base `#1c1b40`), light mode = public information (teal-green accent). Legaton page has a light mode variant (sessions 18, 20, 21).
- **Home (handoff plan):** dashboard-style with left nav; columns **SKILLS / NOTICIAS / FORO**; headline **"Laboratorio de Ingeniería Legal"**; hero copy + CTAs; data visuals (heatmap grid, radar chart, skill onboarding flow, skill execution diagram, 4 compliance fronts) — current home is defined in §3.1 and [`pages/home/DESIGN.md`](pages/home/DESIGN.md).
- **Search / filters by page** (Stitch sessions 12–14): Blogs: search box + category dropdown; Monitoreo: search + date/category; FAQs and Guides: search; Marketplace: no hero image, popular/latest documents, categories, search + category filter; Skills: category-grouped cards. Current page-level GET filters remain where implemented; only the global topbar search box was removed for now.
- **Positioning:** AI skills + content about AI/privacy/regulation, not legal counsel (session 1).

## 4. Page detail docs

Chosen pages: **21** (19 labeled pages from the Miro final columns + Home from the Miro center cluster + About from Stitch). Each folder has:

- `DESIGN.md` — Miro final image reference, fix comments, Stitch HTML/CSS source and prompt.
- Mockup PNG — final Miro image in [`miro/images/`](miro/images/) (`<slug>.png`; Home: `home-1.png` … `home-6.png`; none for About).
- `index.html` — Stitch export (Tailwind CDN markup).
- `styles.css` — inline CSS extracted from the export.
- `tailwind.config.js` — theme (colors, fonts) extracted from the export.
