# JurisDATA — Website structure (as planned in Miro)

Source: Miro board [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/), diagram **"Mapa del sitio"** (`x≈4537–5657, y≈-2934…-1655`) plus the final page columns and the Stitch session notes.

> Miro node **TYCO = T&C (Terms & Conditions)**, confirmed. **About** is in the Miro sitemap but has no final Miro mockup; its design comes from the last Stitch About draft (`About — Neural Command Center (Enhanced)`).
>
> **Status:** this page records the original Miro handoff plan. Current owner-approved site cleanup decisions (Dec 2026: cleanup PR #11) are in §3.1 and `brand/DESIGN.md` §11; where the older handoff notes conflict with §3.1, the current implementation wins.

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

### 3.1 Current implemented state (owner-approved Dec 2026: cleanup PR #11)

- **Primary navigation (CMS-managed, seed subset):** **Home** (`/`), **Blogs** (`/posts`), **Guías** (`/guides`). Menus stay CMS-managed; `Base.astro` only filters menu items defensively through `isSectionEnabledPath` from `src/config/sections.ts`.
- **Hidden sections:** **Legaton** (`/legaton`), **Skills** (`/skills`), **Monitoreo** (`/monitoring`), **Cine** (`/cine`), and **Marketplace** (`/marketplace`, `/products/*`) are disabled (`enabled: false`) in the typed `SECTIONS` registry. `src/middleware.ts` returns the standard `/404` for their routes while disabled, including `/products/*` detail paths. Content stays in EmDash, so re-enabling a section is a registry flag + CMS menu edit.
- **Search:** the topbar search box and admin button were removed. `search` is disabled in the registry (`.enabled=false`, path `/search`) because there is no CMS menu entry point; re-enable it together with a CMS menu entry. `search.astro` derives its collections, labels, description, and page-template targets from enabled registry sections (`enabledSearchCollections()`); disabled sections never appear in results or copy. The 404 page hides its search button while search is disabled; About hides its Legaton/Skills buttons and cards; api-docs hides the Skills resource link; the `pages/[slug]` sidebar hides the search link.
- **Naming:** user-facing **Intelligence** is replaced by **Blogs** (nav, home module, listing, breadcrumbs, category/tag pages, search, 404); canonical routes `/posts`, `/category`, `/tag` are unchanged. **About** is labeled **Nosotros** (footer link, page title, breadcrumb, eyebrow `NOSOTROS // MISIÓN`); route `/about` is unchanged, and `About` remains only the historical Miro/Stitch name.
- **Footer (CMS-managed, seed subset):** **Términos** (`/terms`), **Privacidad** (`/privacy`), **FAQ** (`/faq`), **Nosotros** (`/about`). Removed footer widget copy ("Blindaje legal y seguridad jurídica para todos.") and removed footer items API Docs, Guías, Fun, Transparencia, RSS, and Buscar; the bottom row shows only `©` plus `Información legal técnica · No es asesoría jurídica`. Legaton still supports `footerMenu={false}` if re-enabled.
- **Home:** order hero → Blogs module (gated by `isHomeModuleEnabled("blogs")`, mapped to `posts`) → newsletter CTA. Removed `JURISDATA // PANEL`, `DATOS DEL SITIO`, `MÉTODO`, `COMPLIANCE`, and `MARKETPLACE` sections. Hero body has no em dash; hero CTAs `VER BLOGS` → `/posts` and `CONOCE NUESTRA MISIÓN` → `/about`. The newsletter CTA is the CMS `pages.home` `cta` block (no code override): heading "Recibe el brief legal para legal engineers", button "Suscribirme al boletín" → `mailto:hablemos@jurisdata.me?subject=Suscribirme%20al%20bolet%C3%ADn`. Seed home excerpt/content and site tagline/meta drop skills/inteligencia/monitoreo wording.
- **Spanish UI copy:** never use an em dash; use commas or periods.
- **Production status:** code and seed changes are on PR #11 (`home-cleanup`). The live CMS content migration (menus, home layout CTA/hero/excerpt, footer `About`→`Nosotros` label) is **not** applied in production yet; it is pending owner approval, a backup, and a disposable-copy rehearsal. Design/style/branding iteration is stacked PR #17.

### 3.2 Miro handoff rules (historical)

From Miro comments and Stitch session prompts (superseded where §3.1 differs):

- **Left navigation menu** is the main navigation (Miro Home + session 11). It can collapse into a **thin rail with icons only** — it must not disappear completely (Miro Home fix note).
- **Top-left:** only the **JurisDATA horizontal logo** (session 9).
- **Footer links (handoff plan):** Terms and conditions, Privacy, API documentation, Guides, FAQs, About, social networks, and **Fun** (snake game) (session 15). The **Legaton page has no footer menu** (sessions 19–21).
- **Theme switch:** dark mode ↔ light mode. Dark mode = private information (base `#1c1b40`), light mode = public information (teal-green accent). Legaton page has a light mode variant (sessions 18, 20, 21).
- **Home (handoff plan):** dashboard-style with left nav; columns **SKILLS / NOTICIAS / FORO**; headline **"Laboratorio de Ingeniería Legal"**; hero copy + CTAs; data visuals (heatmap grid, radar chart, skill onboarding flow, skill execution diagram, 4 compliance fronts). Current home is defined in §3.1 and [`pages/home/DESIGN.md`](pages/home/DESIGN.md).
- **Search / filters by page** (Stitch sessions 12–14): Blogs: search box + category dropdown; Monitoreo: search + date/category filters; FAQs and Guides: search; Marketplace: no hero image, popular/latest documents, categories, search + category filter; Skills: category-grouped cards. Current page-level GET filters remain where implemented; only the global topbar search box was removed for now.
- **Positioning:** AI skills + content about AI/privacy/regulation, not legal counsel (session 1).

## 4. Page detail docs

Chosen pages: **21** (19 labeled pages from the Miro final columns + Home from the Miro center cluster + About from Stitch). Each folder has:

- `DESIGN.md` — Miro final image reference, fix comments, Stitch HTML/CSS source and prompt.
- Mockup PNG — final Miro image in [`miro/images/`](miro/images/) (`<slug>.png`; Home: `home-1.png` … `home-6.png`; none for About).
- `index.html` — Stitch export (Tailwind CDN markup).
- `styles.css` — inline CSS extracted from the export.
- `tailwind.config.js` — theme (colors, fonts) extracted from the export.
