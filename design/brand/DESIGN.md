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

### Use-of-color guardrails (enforced in `src/styles/theme.css`)

- **Teal-green is a solid accent only:** links, buttons, borders, labels, underlines and small highlight marks (nav active state, section markers, card edge, form focus).
- **Never use teal-green as a surface background** (hero, CTA, cards, page sections). Surfaces use light gray, white, or ultra-light lilac (dark equivalents in dark mode); green never tints a large surface.
- **Never use teal-green in shadows, glows, drop shadows or gradients.** Green-tinted shadows are off-brand. Depth comes from 1px borders, neutral inset shadows, or the subtle purple glow token (`--jd-glow`).
- **No gradient fills on surfaces** (hero, CTA, cards). Use solid brand surfaces with green borders/accents instead.
- **No non-brand colors in light mode:** light-mode danger uses brand purple `#4a3585`; brand green `#096a57` remains the accent.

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
- **Never use green/teal shadows or gradients** (see §1 Use-of-color guardrails). Outer glows use the purple `--jd-glow` token only.

## 5. Shapes

- Soft-industrial: default radius **0.25rem (4px)**; larger containers 4px; tags/capsules may use `full`.
- Runtime rounded steps: `sm 0.125rem`, `DEFAULT 0.25rem`, `md 0.375rem`, `lg 0.5rem`, `xl 0.75rem`, `full 9999px`.
- Buttons/tags may look chamfered through 1px borders; system notifications may use 0px corners.

## 6. Components (from Silk Dark, adapted to the final palette)

- **Buttons:** primary solid purple (`#5a42a3`) with light text (`#f1f2f4`); secondary transparent with 1px teal (`#34dca2`) border and mono label.
- **Inputs:** recessed look (darker inner surface), focus line in teal/purple.
- **Chips/Tags:** monospaced text inside a subtle dark-blue capsule; teal for "active"/"verified".
- **Cards:** no shadows; 1px border; subtle horizontal rule under card headers.
- **Data tables:** high density, zebra rows, horizontal dividers only.
- **Terminal block:** recessed background, JetBrains Mono text (logs, clauses, code).

## 7. Brand copy examples (from Miro sticky notes)

- Headline: **"Laboratorio de Ingeniería Legal"**.
- Hero copy: *"Sabemos que no sabes preguntarle a la IA (casi nadie sabe). Nosotros ya hicimos las preguntas difíciles por ti — bienvenido al lado feliz del derecho."*
- Brand lockup / label: `JURISDATA // LEGAL_ENGINEERING_LAB`.
- CTAs: `[ VER SKILLS DE COMPLIANCE ]`, `[ CONOCE NUESTRA MISIÓN ]`.
- Section names on Home: `SKILLS`, `NOTICIAS`, `FORO`.
- Tone: tech/hacker privacy ("Privacidad estilo techi, hacker, blockchain"), security-first, evidence-based, no legal counsel — AI skills + document automation.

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
