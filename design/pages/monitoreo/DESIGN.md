# Monitoreo (news monitoring) — DESIGN.md

- **Brand:** JurisDATA — Galactic / Cyber-Legal, dark mode based on dark blue (`../../brand/DESIGN.md`)
- **Site structure:** see [`../../SITE-STRUCTURE.md`](../../SITE-STRUCTURE.md)
- **Miro board (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Monitoreo (noticias)`
- **Miro final image:** resource `3458764518122849588` (widget `3458764680197625436`, canvas 8892,792, 1371×1600)
- **Mockup file (in this repo):** [`monitoreo.png`](../../miro/images/monitoreo.png)

## Fix comments from Miro

- Última noticia
- "Algo pasó que probablemente te afecta a TI directamente y necesitas actuar".
- Filtrar por sector (salud, financiero, construcción, telecomunicación).
- Sería una columna donde vas apilando líneas cortas cada vez que pasa algo relevante — sin necesidad de escribir un artículo completo por cada una. Por ejemplo: /  / ⚠ Nueva circular de la SIC sobre trazabilidad de IA — hace 2h / ⚠ Corte Constitucional admite demanda sobre vigilancia algorítmica — hace 5h / ⚠ MinTIC publica borrador de reglamento de datos biométricos — hace 1d / Cada línea es casi un "nos enteramos de esto" — no tiene que llevar a ninguna parte /  / AUTOMATIZAR /  / conectarlo a un scraper de la Gaceta Oficial, del sitio de la SIC, o de bases de jurisprudencia, en vez de que tú tengas que escribir cada línea a mano.

## Stitch export (implementation reference)

- **Screen:** Monitoring — AI & Compliance Intel (Filtered) (`d01a1ff21e1242d189f0a223a4eb3577`), generator `polish_edit_theme_agent`, design system `Silk Dark`
- **HTML:** [`index.html`](index.html) — Stitch export, Tailwind CDN classes
- **CSS:** [`styles.css`](styles.css) — inline CSS extracted from the export
- **Tailwind theme:** [`tailwind.config.js`](tailwind.config.js) — color/typography theme extracted from the export
- **Stitch prompt:** Add a search bar and a row of filters (Date, Category) to the top of the monitoring feed. Ensure they match the established "hacker-legal" aesthetic with dark borders and neon accents. Place them just above the 'Regulatory Shifts' heading.

> The Miro board is the final source of truth. Stitch HTML/CSS is an earlier implementation reference and may not include the latest Miro fix comments.
