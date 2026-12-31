# Design system

Read before changing how anything looks. Brand intent lives in `design/brand/DESIGN.md`; the page's own notes are in `design/pages/<slug>/DESIGN.md` with its PNG in `design/miro/images/`. The PNGs contain placeholder branding, old copy and invented metrics: take layout from them, never content.

## Where a visual change goes

| Change | Place |
|---|---|
| A color, for the whole site | Its token in `:root` of `src/styles/theme.css`, plus the matching value in the `@supports` fallback below it |
| Fonts | `fonts` in `astro.config.mjs` |
| One component everywhere it appears | Its `jd-*` class in `src/styles/theme.css` |
| One page only | The page's own `<style>` block, using tokens |
| Dark and light at once | `light-dark(<light>, <dark>)` in the token. Components never test the theme |

`src/styles/tokens.css` is the template default and stays unedited; `theme.css` overrides it.

The side menu, phone top bar, news bar, newsletter block and footer are dark in both modes. They set `color-scheme: dark`, so use the same tokens inside them and the dark values apply.

## Color roles

Pick a token by meaning, so a palette change reaches every use.

| Meaning | Token |
|---|---|
| Links, focus, emphasis (text) | `--color-action` |
| Primary buttons, selected items (fill) | `--color-fill` with `--color-on-fill` text |
| Page, panel, card | `--color-bg`, `--color-surface`, `--color-surface-raised` |
| Text by importance | `--color-text`, `--color-text-secondary`, `--color-muted` |
| Low, medium, high risk | `--color-success`, `--color-warning`, `--color-danger` |
| Category chips | `--color-accent-lilac` |

Risk colors carry meaning, so they stay different from each other and from the brand accents in both modes, and always appear with a text label. `tests/theme-tokens.test.mjs` checks this together with AA contrast.

Light is the "public information" look and dark the "private information" look. That is visual only: access is always decided on the server.

## Components

Reuse from `src/components/ui/` before writing markup: `Card`, `Button`, `Chip`, `SectionHeader`, `Breadcrumbs`, `EmptyState`, `FilterBar` (GET forms), `Accordion`, `Tabs`, `TocNav`, `RiskMeter`, `Icon` (local SVG), and the charts, which need a text alternative.

`src/layouts/Base.astro` owns the shell: menus, theme switch, mobile drawer, footer, widget area, and the EmDash hooks (`EmDashHead`, `EmDashBodyStart`, `EmDashBodyEnd`) that admin editing depends on. Pages use it and never rebuild parts of it.

## Verify a visual change

Look at the page in light and dark, at 320px and at desktop width. Done when all of these hold in every combination:

- no horizontal scroll, and nothing cut off;
- every control is reachable and visible with the keyboard alone;
- the page is still usable with reduced motion;
- there is one `<main>` and one `<h1>`;
- the PR contains before and after screenshots of both modes.
