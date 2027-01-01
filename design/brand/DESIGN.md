---
name: JurisDATA — Galactic Design System
brand: JurisDATA
style: Galactic / Cyber-Legal
mode: dark-first (dark blue base) with light mode for public information
colors:
  dark_blue: '#1c1b40'
  purple: '#5a42a3'
  lilac: '#baaee9'
  teal: '#34dca2'
  light_gray: '#f1f2f4'
  ultra_light_lilac: '#e4e4f2'
typography:
  headings: Josefin Sans
  body: Poppins
  mono: JetBrains Mono
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  gutter: 16px
  margin_mobile: 16px
  margin_desktop: 32px
  container_max: 1440px
---

# JurisDATA — Brand & Design Parameters

Single brand: **JurisDATA**. One project, two working sources:

| Source | Role |
|---|---|
| [Miro — Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) | **Final** page designs + fix comments (source of truth for pages and palette) |
| [Stitch — Galactic Privacy Legal Hub](https://stitch.google.com/projects/8177823146573612939) | Design system (`Silk Dark`) + generated page HTML/prompts (source for components and implementation) |

Style: **Galactic / Cyber-Legal**. Dark mode based on **dark blue** (`#1c1b40`), hacker/tech privacy aesthetic, purple for highlights/logo, teal-green for public information.

> **Current state:** §11 records what is implemented. Where the Miro or Stitch notes below conflict with §11, §11 wins.

## 1. Brand palette (final — Miro)

Defined on the Miro board ("Página web → Colores / Tipografía").

| Token | Hex | Name in Miro | Use |
|---|---|---|---|
| `--jd-dark-blue` | `#1c1b40` | Azul oscuro | Dark mode base / private information |
| `--jd-purple` | `#5a42a3` | Morado principal | Primary highlight, logo, accents ("toques coquetos") |
| `--jd-lilac` | `#baaee9` | Lila | Secondary purple, text/highlights on dark |
| `--jd-teal` | `#34dca2` | Verde azul | Light mode / public information accent, success, data |
| `--jd-light-gray` | `#f1f2f4` | Gris claro | Light surfaces / text on dark |
| `--jd-ultra-light-lilac` | `#e4e4f2` | Lila ultra claro | Light mode surfaces / subtle purple tint |

**Mode rule (sticker on board):**

> Mantener los mismos colores. Light mode -> info publica (verde azul) / Dark mode -> info privada (azul oscura) / Morado para resaltar, logo y toques coquetos

- **Dark mode** = private information. Base `#1c1b40`.
- **Light mode** = public information. Teal-green (`#34dca2`) as accent.
- **Purple** (`#5a42a3`) is for highlights, the logo, and small accent details — not large backgrounds.

## 2. Typography (final — Miro)

| Role | Font | Miro label |
|---|---|---|
| Headings / titles | **Josefin Sans** | "Títulos: Josefine" |
| Body / general text | **Poppins** | "TExto general: Poppins" |
| Code, metadata, citations, terminal | **JetBrains Mono** | from Silk Dark (Stitch) |

### Typographic scale — Silk Dark (Stitch)

| Style | Font | Size | Weight | Line height | Tracking |
|---|---|---|---|---|---|
| headline-xl | Plus Jakarta Sans* | 40px | 800 | 48px | -0.02em |
| headline-lg | Plus Jakarta Sans* | 32px | 700 | 40px | -0.01em |
| headline-md | Plus Jakarta Sans* | 24px | 700 | 32px | — |
| body-lg | Plus Jakarta Sans* | 18px | 400 | 28px | — |
| body-md | Plus Jakarta Sans* | 16px | 400 | 24px | — |
| body-sm | Plus Jakarta Sans* | 14px | 400 | 20px | — |
| mono-label | JetBrains Mono | 13px | 500 | 16px | 0.05em |
| mono-data | JetBrains Mono | 14px | 400 | 20px | — |
| headline-lg-mobile | Plus Jakarta Sans* | 28px | 700 | 36px | — |

\* Stitch generated the screens with `Plus Jakarta Sans` (Silk Dark). **Miro is final: use Josefin Sans for titles and Poppins for body**, keep JetBrains Mono for technical labels/data. The scale (sizes/weights/line-heights) still applies.

## 3. Layout & spacing — Silk Dark (Stitch)

- **4px base unit**; gutters `16px`; mobile margin `16px`; desktop margin `32px`; container max `1440px`.
- 12-column fluid grid on desktop, 4-column grid on mobile.
- High-density views (dashboards, document lists): compact spacing (8–12px gutters).
- Editorial/marketing pages: expansive spacing (24px+).
- Group content into modular blocks with thin, high-contrast borders.

## 4. Elevation & depth ("Recessed Cyber-Ink")

- Depth is inverted: the floor is cut into, not shadowed.
- Inputs and secondary containers use inner (`inset`) shadows to look carved into the surface.
- Hierarchy via 1px borders; primary elements: 0.5px solid purple border + subtle 2px outer glow.
- Modals/overlays: heavy backdrop blur (20px), ~60% opacity dark-blue tint.
- Avoid fuzzy black drop shadows.

## 5. Shapes

- Soft-industrial: default radius **0.25rem (4px)**; larger containers 4px; tags/capsules may use `full`.
- Runtime rounded steps: `sm 0.125rem`, `DEFAULT 0.25rem`, `md 0.375rem`, `lg 0.5rem`, `xl 0.75rem`, `full 9999px`.
- Buttons/tags may look chamfered through 1px borders; system notifications may use 0px corners.

## 6. Components (from Silk Dark, adapted to the final palette)

- **Buttons:** `.jd-btn--primary` is brand teal (`--color-fill`) with dark blue text (`--color-on-fill`) in both modes. `.jd-btn--secondary` is transparent with a 1px border and text in `--color-outline-action`: dark blue in light mode, teal in dark mode. `.jd-btn--ghost` uses a surface fill.
- **Inputs:** recessed look (neutral inset `--jd-recessed`), focus outline in `--color-focus`. On viewports ≤1024px, form controls are 16px font size (prevents iOS zoom) and ≥44px tall.
- **Chips/Tags:** monospaced text inside a subtle capsule; lilac for category/identity chips, neutral capsule with teal text for verified/active states, neutral for informational notes, amber for cautions.
- **Cards:** no outer shadows; solid `--color-surface`; 1px neutral `--color-border-subtle` hairline (neutral `--color-border` on hover); title turns teal on hover; subtle horizontal rule under headers. Compact blog card (`.jd-card.jd-brief`): no accent bar; 64px square thumbnail beside content, muted mono date, 2-line title clamp, 1-line excerpt clamp, no footer divider, teal `Leer análisis →` footer. Article headers add a 1px rule under the metadata row.
- **Hero:** no box. The title sits on a highlighter stroke (`--color-highlight`): teal in light mode, purple in dark mode. One column when there is no image.
- **CTA:** a dark panel in both modes, part of the frame (§11.2).
- **Topbar:** sticky; narrow screens show menu button + JURISDATA brand; respects safe-area insets.
- **Data tables:** high density, zebra rows, horizontal dividers only.
- **Terminal block:** recessed background, neutral 1px border, compact padding, JetBrains Mono text (logs, clauses, code); compact wrapping on mobile with no preformatted indentation overflow.

## 7. Brand copy (current implemented site)

- Headline: **"Laboratorio de Ingeniería Legal"**.
- Hero copy: *"Sabemos que no sabes preguntarle a la IA (casi nadie sabe). Nosotros ya hicimos las preguntas difíciles por ti. Bienvenido al lado feliz del derecho."* (no em dash).
- Brand lockup / label: `JURISDATA // LEGAL_ENGINEERING_LAB`.
- Hero CTAs: `VER BLOGS` → `/posts`, `CONOCE NUESTRA MISIÓN` → `/about`.
- Home section: eyebrow `FORO`, title `Blogs`, description `Análisis legal y técnico publicado en el sitio.`, link `Ver Blogs` → `/posts`; latest posts.
- Final home CTA (newsletter, CMS `pages.home` `cta` block with no code override):
  - Heading: **"Recibe el brief legal para legal engineers"**.
  - Body: *"Regulación de IA, privacidad, datos y automatización explicados con rigor técnico. Un boletín para legal engineers que quieren entender el derecho que viene. Sin ruido."*
  - Button: `Suscribirme al boletín` → `/legal-wire#boletin`.
- Tone: tech/hacker privacy ("Privacidad estilo techi, hacker, blockchain"), security-first, evidence-based, no legal counsel — AI skills + document automation.
- **Spanish UI copy rule:** never use an em dash in user-facing Spanish copy; use commas or periods.

## 8. Stitch `Silk Dark` tokens (reference)

Full DESIGN.md: [`design/stitch/design-systems/Silk-Dark.md`](../stitch/design-systems/Silk-Dark.md) (YAML frontmatter + Brand & Style, Colors, Typography, Layout, Elevation, Shapes, Components).

Stitch Silk Dark surface/action roles (M3 naming):

- Surfaces: `surface #121222`, `surface-container-lowest #0c0c1d`, `surface-container #1e1e2f`, `surface-container-highest #333345`.
- Text: `on-surface #e3e0f8`, `on-surface-variant #cfc2d6`, `outline #988d9f`.
- Primary: `primary #ddb7ff`, `primary-container #b76dff`, `on-primary #490080`.
- Secondary (teal): `secondary #4fdbc8`, `secondary-container #04b4a2`.
- Tertiary (green): `tertiary #4ae176`, `tertiary-container #00a74b`.
- Error: `error #ffb4ab`, `error-container #93000a`.
- Only `Silk Dark` is kept in this bundle (the chosen design system, used by the final screens). The early `Silk` and unused `Lumina Tactile` systems are not included.

## 9. Apply to this site (Astro + EmDash)

1. Copy [`theme.css`](theme.css) into `src/styles/theme.css` (overrides `src/styles/tokens.css`).
2. Load the fonts in `astro.config.mjs` (`fonts` array): **Josefin Sans** (headings), **Poppins** (body), **JetBrains Mono** (code). `--font-heading` is already `var(--font-body)`; override it in `theme.css` as done there.
3. Tokens for scripts/design tools: [`tokens.json`](tokens.json).

## 10. Source notes / gaps

- Miro page images were read as metadata (resource IDs); original binaries were not downloaded (Miro renders them in canvas). Download from the board if needed.
- Stitch design system is one `DESIGN.md` per **design system** (`Silk Dark`), not one per screen via API. The per-page docs in `design/pages/<slug>/DESIGN.md` exist only for the chosen pages (21: 20 from Miro + About from the last Stitch draft) and combine the final Miro image + fix comments + mapped Stitch HTML/CSS.
- Board fix notes not tied to one page: see [`design/miro/pages.json`](../miro/pages.json) (`general_tasks`).

## 11. Current implementation

### 11.1 Content and navigation

- **Navigation, hidden sections, search, footer, naming and home order:** see `design/SITE-STRUCTURE.md` §3.1.
- **Spanish copy rule:** never use an em dash in user-facing Spanish copy; use commas or periods.

### 11.2 Color

Values live in `src/styles/theme.css`. How to choose a token is in `Skills/jurisdata-web/references/design.md`.

- **The frame is dark in both modes:** side menu, phone top bar, news bar, newsletter block and footer. It uses `color-scheme: dark`, so the same tokens resolve to their dark values. In light mode the page inside the frame is white.
- **Teal is the action accent.** As a fill (`--color-fill`) it is the brand teal `#34dca2` under dark blue text: primary buttons, the active menu item and selected tabs. As text (`--color-action`) it is dark green on white, because the brand teal is too pale to read there.
- **Teal stays off large areas:** it never fills a page, panel or card, and never glows or casts a shadow.
- **Lilac and purple are brand identity:** logo details, text selection, category chips and the title highlight in dark mode. They never fill a button.
- **Risk uses green, amber and red**, always with a text label, so high risk stands out from the brand purple.
- **Containers** use solid surfaces with a neutral 1px border. There are no gradients or accent bars.

### 11.3 Components

- **Blog cards** (`.jd-card.jd-brief`): 64px thumbnail beside the text, two-line title, one-line excerpt.
- **Post briefing panel** (`.jd-meta-compact`): one row per item, about half the previous height.
- **Table of contents** (`TocNav`): muted text without underlines. A small teal square and bold text mark the section being read. Every page uses this one component.
- **Sidebar:** the active item is a teal fill with dark blue text. Collapsed, it is a thin rail of icons, as the Miro note asks.

### 11.4 Small screens

- Controls are at least 44px tall, and form text is 16px so iOS does not zoom.
- The drawer locks page scroll, traps focus and closes with Escape. Safe-area insets are respected.
