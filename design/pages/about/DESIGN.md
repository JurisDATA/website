# Nosotros (About) — DESIGN.md

- **Brand:** JurisDATA — Galactic / Cyber-Legal, dark mode based on dark blue (`../../brand/DESIGN.md`)
- **Site structure:** see [`../../SITE-STRUCTURE.md`](../../SITE-STRUCTURE.md) — node `About` in the Miro sitemap
- **Miro reference:** planned in the Miro sitemap ("Mapa del sitio" → `About`). No final Miro page mockup exists; this page uses the last Stitch About draft as the design source.
- **Current visible label (owner-approved Dec 2026: cleanup PR #11):** **Nosotros** in the footer link, page title, breadcrumb, and eyebrow (`NOSOTROS // MISIÓN`). Route stays `/about`; seed page title is `Nosotros`. `About` remains only the historical Miro sitemap node and Stitch screen name.

## Implemented cleanup (owner-approved Dec 2026: cleanup PR #11 — current)

- **Section links:** the Legaton and Skills buttons and cards render only when the matching section is enabled in `src/config/sections.ts` (`isSectionEnabled("legaton")` / `isSectionEnabled("skills")`); both are disabled now, so the page shows neither.
- **Shell:** primary nav seed subset Home / Blogs / Guías; footer Términos / Privacidad / FAQ / Nosotros; topbar search box and admin button removed; global search disabled while there is no CMS menu entry point.
- **Live state:** seed/code cleanup is on PR #11; the production CMS content migration (footer `About`→`Nosotros` label and page title) is pending owner approval, backup, and disposable-copy rehearsal.

## Mockup

- No Miro mockup exists for this page (About is only in the Miro sitemap). Design source: the Stitch export below.

## Fix comments from Miro

- None (no final Miro mockup for this page).

## Stitch export (design source)

- **Screen:** About — Neural Command Center (Enhanced) (`0a7e46d6cfaa423f93cd8214d3708bd5`), generator `polish_edit_theme_agent`, design system `Silk Dark`
- **HTML:** [`index.html`](index.html) — Stitch export, Tailwind CDN classes
- **CSS:** [`styles.css`](styles.css) — inline CSS extracted from the export
- **Tailwind theme:** [`tailwind.config.js`](tailwind.config.js) — color/typography theme extracted from the export
- **Stitch prompt:** Remove the FAQ section from the bottom of the About page. To make the page "more interesting," add a dynamic "System Infrastructure" or "Network Map" visual section that explains the technology stack in a stylized, geeky way. Enhance the mission statement with a more immersive "Mission Directive" UI that uses terminal-style scanning animations or decorative technical overlays. Keep the minimalist hacker aesthetic and galactic colors.

> Content requested for this page (Stitch session, historical): our history, what inspires us, the team, social proof / impact data, and a call to action to start a document with Legaton and see skills. Current Legaton/Skills buttons and cards are hidden while those sections are disabled in the registry.
