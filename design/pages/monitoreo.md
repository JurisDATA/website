# Monitoreo (news) — DESIGN.md
- **Brand:** JurisDATA (Galactic / Cyber-Legal, dark mode based on dark blue)
- **Status:** Final page design in Miro, with fix comments where noted.
- **Miro board:** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Monitoreo (noticias)`
- **Miro final image:** resource `3458764518122849588` (widget `3458764680197625436`, canvas position 8892,792, size 1371×1600). Download it from the board via right-click → Download.

## Fix comments (Miro stickies near this page)
- Última noticia
- "Algo pasó que probablemente te afecta a TI directamente y necesitas actuar".
- Filtrar por sector (salud, financiero, construcción, telecomunicación).
- Sería una columna donde vas apilando líneas cortas cada vez que pasa algo relevante — sin necesidad de escribir un artículo completo por cada una. Por ejemplo: /  / ⚠ Nueva circular de la SIC sobre trazabilidad de IA — hace 2h / ⚠ Corte Constitucional admite demanda sobre vigilancia algorítmica — hace 5h / ⚠ MinTIC publica borrador de reglamento de datos biométricos — hace 1d / Cada línea es casi un "nos enteramos de esto" — no tiene que llevar a ninguna parte /  / AUTOMATIZAR /  / conectarlo a un scraper de la Gaceta Oficial, del sitio de la SIC, o de bases de jurisprudencia, en vez de que tú tengas que escribir cada línea a mano.

## Stitch source screens
- **Monitoring — AI & Compliance Intel** — generator: `Silk Dark`; HTML: `design/stitch/html/Monitoring-AI-Compliance-Intel-f5556430.html`
  - Prompt: A 'Monitoring' page for AI, compliance, and cybersecurity news. Feature a scrolling ticker or feed of high-priority security alerts, featured analysis cards for major regulatory shifts (e.g., 'EU AI Act Enforcement Metrics'), and a dedicated section for 'Critical Vulnerabilities' in LLMs. Maintain the hacker/terminal aesthetic with dark blue/purple backgrounds, teal accents, and monospace text for logs. Include a 'Li…
- **Monitoring — AI & Compliance Intel (Filtered)** — generator: `Silk Dark`; HTML: `design/stitch/html/Monitoring-AI-Compliance-Intel-Filtered-d01a1ff2.html`
  - Prompt: Add a search bar and a row of filters (Date, Category) to the top of the monitoring feed. Ensure they match the established "hacker-legal" aesthetic with dark borders and neon accents. Place them just above the 'Regulatory Shifts' heading.
- **News — EU AI Act Intelligence Report** — generator: `Silk Dark`; HTML: `design/stitch/html/News-EU-AI-Act-Intelligence-Report-dbfc60e5.html`
  - Prompt: A high-fidelity news article page for JurisDATA. Title: "EU AI Act: The Enforcement Era Begins". The layout should look like a "Technical Briefing" or "Intelligence Report". Include: - A header with "CLASSIFIED" or "INTERNAL USE ONLY" tags. - A main content area with a mix of text, terminal-style law snippets, and a "Risk Level: HIGH" meter. - A sidebar with "Metadata" (Published date, Author node, Compliance tags) a…

## Shared brand and tokens
Use `design/brand/DESIGN.md`, `design/brand/tokens.json`, and `design/brand/theme.css`.
