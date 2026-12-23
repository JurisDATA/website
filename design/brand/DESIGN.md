---
name: JurisDATA — Galactic Design System
brand: JurisDATA
style: Galactic / Cyber-Legal
mode: dark-first (dark blue base) with light mode for public information
status: implemented design iteration (owner-approved Dec 2026: design PR #17)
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

> **Current design state (owner-approved Dec 2026: design PR #17):** §11 records the implemented design decisions (brand tokens/guardrails, teal interaction accent, neutral hairlines, no gradients or green surfaces/shadows, compact blog cards and briefing panel, preserved CMS footer, responsive rules). Where older Miro/Stitch notes below conflict with §11 or with the semantic tokens in §1, §11 and the implemented tokens win.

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

### Semantic tokens — implemented WCAG AA corrections (`src/styles/theme.css`)

| Role | Light | Dark |
|---|---|---|
| `--color-bg` | `#f1f2f4` | `#1c1b40` |
| `--color-bg-subtle` | `#ffffff` | `#16153a` |
| `--color-surface` (hero, CTA, cards) | `#e4e4f2` | `#24224f` |
| `--color-surface-raised` | `#ffffff` | `#2b2957` |
| `--color-text` | `#1c1b40` | `#f1f2f4` |
| `--color-text-secondary` | `#46436b` | `#baaee9` |
| `--color-muted` | `#5a5778` | `#a7a2c8` |
| `--color-border` | `#c9c6e0` | `#38356a` |
| `--color-border-subtle` | `#dedcee` | `#2b2957` |
| `--color-brand` | `#096a57` | `#baaee9` |
| `--color-brand-hover` | `#085a4a` | `#d4ccf5` |
| `--color-on-brand` | `#ffffff` | `#1c1b40` |
| `--color-action` | `#096a57` | `#34dca2` |
| `--color-action-hover` | `#085a4a` | `#5fe8b8` |
| `--color-on-action` | `#ffffff` | `#1c1b40` |
| `--color-focus` | `#096a57` | `#34dca2` |
| `--color-accent-teal` | `#096a57` | `#34dca2` |
| `--color-accent-lilac` | `#4a3585` | `#baaee9` |
| `--color-accent-purple` | `#4a3585` | `#c4b8f0` |
| `--color-success` | `#096a57` | `#34dca2` |
| `--color-warning` | `#4a3585` | `#baaee9` |
| `--color-danger` | `#4a3585` | `#ff9a9a` |
| `--color-info` | `#1f5f8b` | `#8ecdf7` |

- Measured contrast corrections: light brand/action `#096a57` is 5.84:1 on `#f1f2f4`, 5.19:1 on `#e4e4f2`, and white on it is 6.54:1; light muted `#5a5778` is 6.11:1 on `#f1f2f4`, 5.43:1 on `#e4e4f2`; dark lilac `#baaee9` is 8.06:1 on `#1c1b40`, 7.36:1 on `#23214f`.
- Dark action teal `#34dca2` is 9.3:1 on `#1c1b40`; dark ink `#1c1b40` on teal fill is also 9.3:1. It also passes AA on card surfaces (`#24224f`, `#2b2957`).
- Light mode has **no non-brand red**: danger uses brand purple `#4a3585`. Dark mode uses `#ff9a9a` for danger contrast only. Caution/warning uses lilac (`#baaee9` dark, `#4a3585` light); no amber/orange anywhere. Light mode action uses `#096a57`; dark mode action uses `#34dca2`.

### Use-of-color guardrails (enforced in `src/styles/theme.css`)

- **Teal-green is an interaction and state accent only:** links, primary and secondary buttons, focus rings, eyebrows (with the 1px eyebrow dash), active nav text + 2px label underline, live/state dots and terminal prompts. Teal never forms a container edge (top, left, right, bottom), accent bar, pill border or pill fill on any box; boxes use neutral 1px hairlines and surface steps.
- **Lilac is brand identity only in dark:** logo details, `::selection`, `--jd-glow`, category chips and risk-medium. Never a filled button background.
- **No amber/orange:** risk and status use teal, lilac and danger only; caution/warning chips use lilac; delayed status uses a danger outline. Risk-low segments are teal, medium lilac, high/critical danger.
- **Never use teal-green as a surface background or large tint** (hero, CTA, cards, page sections). Surfaces use the brand surface tokens in the table above and §6; green never tints a large surface.
- **Never use teal-green in shadows, glows, drop shadows or gradients.** Green-tinted shadows are off-brand. Depth comes from 1px borders, neutral inset shadows, or the subtle purple glow token (`--jd-glow`).
- **No gradient fills anywhere** (hero, CTA, cards, or any page section); no gradient-drawn patterns. Use solid brand surfaces with neutral 1px hairlines; teal stays in type and actions.
- **Purple only for highlights and identity:** purple `--jd-glow` (`0 0 0 1px` purple 45% + `0 0 18px` purple 22%) may be used for primary buttons and logo details; purple/lilac are not large backgrounds.
- **No non-brand colors in light mode:** light-mode danger uses brand purple `#4a3585`; brand green `#096a57` remains the action accent.

## 2. Typography (final — Miro)

| Role | Font | Miro label |
|---|---|---|
| Headings / titles | **Josefin Sans** | "Títulos: Josefine" |
| Body / general text | **Poppins** | "TExto general: Poppins" |
| Code, metadata, citations, terminal | **JetBrains Mono** | from Silk Dark (Stitch) |

### Typographic scale — implemented (`src/styles/theme.css`)

| Role | Font | Size | Weight | Line height | Tracking |
|---|---|---|---|---|---|
| Hero title | Josefin Sans | `clamp(34px, 5vw, 60px)` | 700 | 1.02 | -0.025em |
| Page title | Josefin Sans | `clamp(30px, 4vw, 46px)` | 700 | 1.05 | -0.02em |
| Section title | Josefin Sans | `clamp(21px, 2.4vw, 28px)` | 600 | 1.15 | -0.01em |
| Card title | Josefin Sans | 18px (compact brief cards 15px) | 600 | 1.25 | -0.01em |
| Body / general text | Poppins | 14–16px | 400 | 1.65 | normal |
| Mono labels / metadata | JetBrains Mono | 10–13px | 400–500 | 1.4–1.6 | 0.05–0.12em |

- **Miro is final:** Josefin Sans for titles, Poppins for body, JetBrains Mono for technical labels/data (loaded at build time through `astro.config.mjs` + `<Font>` in `Base.astro`).
- The older Stitch `Silk Dark` scale (`headline-xl` 40px/800 through `headline-lg-mobile` 28px/700) used `Plus Jakarta Sans` in generated screens; it remains a structural reference only and is not used in production typography.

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
- **Never use green/teal shadows or gradients** (see §1 Use-of-color guardrails). Outer glows use the purple `--jd-glow` token only, applied to primary buttons/focus.
- Hero, CTA, cards and compact blog cards use solid surfaces with neutral 1px hairlines; no accent bars, no gradient fills and no green surface tint. CTA steps to `--color-bg-subtle`.

## 5. Shapes

- Soft-industrial: default radius **0.25rem (4px)**; larger containers 4px; tags/capsules may use `full`.
- Runtime rounded steps: `sm 0.125rem`, `DEFAULT 0.25rem`, `md 0.375rem`, `lg 0.5rem`, `xl 0.75rem`, `full 9999px`.
- Buttons/tags may look chamfered through 1px borders; system notifications may use 0px corners.

## 6. Components (from Silk Dark, adapted to the final palette)

- **Buttons:** `.jd-btn--primary` uses `--color-action` (solid green `#096a57` in light mode, bright teal `#34dca2` in dark mode) with `--color-on-action` text and the purple `--jd-glow`; hover uses `--color-action-hover`. `.jd-btn--secondary` is transparent with a 1px action border and mono label; `.jd-btn--ghost` uses a surface fill.
- **Inputs:** recessed look (neutral inset `--jd-recessed`), focus outline in `--color-focus`. On viewports ≤1024px, form controls are 16px font size (prevents iOS zoom) and ≥44px tall.
- **Chips/Tags:** monospaced text inside a subtle capsule; lilac for category/identity chips, neutral capsule with teal text for verified/active states, neutral for informational notes; no amber.
- **Cards:** no outer shadows; solid `--color-surface`; 1px neutral `--color-border-subtle` hairline (neutral `--color-border` on hover); title turns teal on hover; subtle horizontal rule under headers. Compact blog card (`.jd-card.jd-brief`): no accent bar; 64px square thumbnail beside content, muted mono date, 2-line title clamp, 1-line excerpt clamp, no footer divider, teal `Leer análisis →` footer. Article headers add a 1px rule under the metadata row.
- **Hero / CTA:** solid `--color-surface` (CTA `--color-bg-subtle`), 1px neutral `--color-border-subtle` hairline, radius 8px; no gradients, no green surface fill, no outer shadow, no accent bar. Hero collapses to one column when it has no media; distinction comes from type scale, surface step and spacing. Eyebrows use the plain `.jd-eyebrow` 1px dash; section links are plain teal mono text, not pills.
- **Footer:** preserves the current CMS footer: 3-column grid with brand name + site tagline, `Explorar` CMS footer links, social/`Feeds` menu plus RSS/Search links, bottom row `© {year} {siteTitle} · JurisDATA` + legal note, and footer widget area (`WidgetArea name="footer"`); neutral 1px top border; single column on narrow screens.
- **Topbar:** sticky; narrow screens show menu button + JURISDATA brand; respects safe-area insets.
- **Data tables:** high density, zebra rows, horizontal dividers only.
- **Terminal block:** recessed background, neutral 1px border, compact padding, JetBrains Mono text (logs, clauses, code); compact wrapping on mobile with no preformatted indentation overflow.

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

## 11. Implemented design decisions (owner-approved Dec 2026: design PR #17)

Baseline backup branch: `home_backup` preserves the pre-change `design/handoff` state (`cb18d3f`). The information cleanup (navigation, removed home sections, copy corrections, seed) lives on `home-cleanup` (PR #11, targeting `main`). This section records the design/style/branding iteration on `design/style-branding` (PR #17, stacked on PR #11): brand colors/guardrails, teal interaction accent on neutral hairlines (no accent bars or pill tints), no gradients or green surfaces/shadows, compact blog cards and briefing panel, preserved current footer, iPhone responsiveness, and these docs.

### 11.1 Shell and navigation design

- **Layout:** left navigation remains the main navigation: collapsible sidebar to a thin compact-label rail on desktop (localStorage `jd:sidebar-collapsed`), drawer on narrow screens; sticky topbar; narrow phones show only the menu button + `JURISDATA` brand.
- **Theme switch:** dark default; light/dark/system control uses a teal active icon with neutral recess in both modes.
- **Accessibility:** `viewport-fit=cover` + safe-area insets; skip link; focus rings use `--color-focus`; drawer scroll lock, inert/focus trap/Escape; interactive targets ≥44px.
- **Footer:** current 3-column layout preserved on every route (no page opt-out): brand lockup + site tagline from site settings, `Explorar` from the EmDash footer menu, social/`Feeds` menu (with RSS/Search links), `© {year} {siteTitle} · JurisDATA` + legal note, and `<WidgetArea name="footer" />`; neutral 1px top border; single column at ≤720px.
- **Favicon:** native EmDash `EmDashHead` renders `<link rel="icon">` from CMS `siteSettings.favicon`; no static fallback asset in the repo.


### 11.2 Cards, typography and theme

- **Interaction accent:** teal `#096a57` (light) / `#34dca2` (dark) is the interaction and state accent: links, primary and secondary buttons, focus rings, eyebrows + 1px dash, active nav text + 2px underline, live dots and terminal prompts; dark filled buttons use ink `#1c1b40` (9.3:1 contrast). Teal never forms a container edge, accent bar, pill border or pill fill; boxes use neutral hairlines and surface steps. Lilac `#baaee9` is brand identity only in dark (logo details, `::selection`, `--jd-glow`, category chips, risk-medium); never a filled button background. No amber/orange: risk-low is teal, medium lilac, high/critical danger; delayed status is a danger outline; caution chips use lilac.
- **Surfaces / gradients:** hero and cards use solid `--color-surface`; CTA uses `--color-bg-subtle`; all containers use a 1px neutral `--color-border-subtle` hairline; no accent bars, no gradients anywhere; no green surface fills, green shadows or green glows; `--jd-glow` purple only. Light mode danger uses brand purple `#4a3585` (no non-brand red); dark danger `#ff9a9a`.
- **Compact Blog cards / briefing:** `.jd-card.jd-brief` reduces height by ~35–40% (home 218px → 141px measured; `/posts` 238px → 166px): neutral hairline, 64px square thumbnail beside text, muted mono date, 2-line title clamp, 1-line excerpt clamp, no footer divider, teal `Leer análisis →`. The post-detail `BRIEFING` panel is compacted to ~half height with a neutral hairline.
- **Other components:** hero collapses to one column when it has no media; CTA uses the `--color-bg-subtle` surface step and no accent bar; article header has a 1px rule under the metadata row; terminal monitor cards use a neutral 1px border and compact padding; section links are plain teal mono text; active nav is teal text + 2px underline with no box; footer top rule is neutral.

- **Typography:** Josefin Sans headings, Poppins body, JetBrains Mono labels; implemented scale in §2.

### 11.3 Responsive and verification

- **Responsive/iOS:** tested portrait widths `320×568` (iPhone SE 1st), `375×667` (SE/8), `375×812` (X/11 Pro), `390×844` (14), `393×852` (15), `414×896` (11/XR), `430×932` (15 Pro Max) and landscape `844×390`; no horizontal overflow. Interactive controls ≥44px tall, form controls 16px on ≤1024px to avoid iOS zoom, drawer scroll lock/focus trap/Escape, safe-area padding, and full-width mobile filters.
- **Verification:** `npm run build` passes; browser checks cover light/dark, mobile drawer, compact cards with/without media, no amber/gradient regressions, and all public routes at the tested widths.
