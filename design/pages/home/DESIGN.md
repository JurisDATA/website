# Home — DESIGN.md

- **Brand:** JurisDATA — Galactic / Cyber-Legal, dark mode based on dark blue (`../../brand/DESIGN.md`)
- **Site structure:** see [`../../SITE-STRUCTURE.md`](../../SITE-STRUCTURE.md)
- **Miro board (final):** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Home`
- **Miro final images (Home cluster):**
  - resource `3458764518122870104` (widget `3458764680196916752`, canvas 6889,23, 939×752)
  - resource `3458764518147047773` (widget `3458764681244785892`, canvas 7180,502, 604×385)
  - resource `3458764518147049761` (widget `3458764681244848195`, canvas 7154,703, 424×361)
  - resource `3458764518147060315` (widget `3458764681244976833`, canvas 7156,929, 452×431)
  - resource `3458764518147057496` (widget `3458764681245116220`, canvas 7224,1154, 605×314)
  - resource `3458764518147055897` (widget `3458764681245320931`, canvas 7195,1424, 374×363)
- **Mockup files (in this repo):** [`home-1.png`](../../miro/images/home-1.png), [`home-2.png`](../../miro/images/home-2.png), [`home-3.png`](../../miro/images/home-3.png), [`home-4.png`](../../miro/images/home-4.png), [`home-5.png`](../../miro/images/home-5.png), [`home-6.png`](../../miro/images/home-6.png)

## Implemented design state (owner-approved Dec 2026: design PR #17 — current)

- **Blog cards:** `.jd-card.jd-brief` compact cards — solid `--color-surface`, 1px neutral hairline, 64px square thumbnail beside text, muted mono date, 2-line title clamp, 1-line excerpt clamp, no footer divider, teal `Leer análisis →`. Measured height: home 218px → 141px; `/posts` 238px → 166px. The post-detail `BRIEFING` panel is compacted to ~half height as well.
- **Hero:** neutral hairline on `--color-surface`; collapses to a single column when there is no hero media; copy constrained to 860px; plain eyebrow with 1px teal dash.
- **CTA:** `--color-bg-subtle` surface step with neutral hairline; no accent bar, no title bar.
- **Visual guardrails:** hero and cards use solid `--color-surface`, CTA uses `--color-bg-subtle`, all containers use neutral 1px hairlines; teal is an interaction/state accent only (links, buttons, focus, eyebrow dash, active nav underline, terminal prompts) and never a container edge, bar or pill tint; lilac is brand identity only in dark; no amber; no gradients, no green surface backgrounds, no green shadows/glows; purple `--jd-glow` only. Light mode uses brand purple `#4a3585` for danger (no non-brand red).

- **Responsive:** verified on iPhone SE 320×568 / 375×667, X/11 Pro 375×812, 14 390×844, 15 393×852, 11/XR 414×896, 15 Pro Max 430×932, and landscape 844×390; no horizontal overflow.
- **See also:** `brand/DESIGN.md` §11 and `SITE-STRUCTURE.md` §3.1.

## Fix comments from Miro

- JURISDATA // LEGAL_ENGINEERING_LAB
- Que se puede esconder el nav-bar y que al colapsar, quede una franja delgada con solo los íconos (no que desaparezca del todo)
- Partir está columna en dos para agregar las últimas skills y las últimas noticias
- headline principal:  / Laboratorio de Ingeniería Legal
- Sabemos que no sabes preguntarle a la IA (casi nadie sabe). Nosotros ya hicimos las preguntas difíciles por ti —  bienvenido al lado feliz del derecho
- SKILLS
- NOTICIAS
- FORO
- [ VER SKILLS DE COMPLIANCE ]
- [ CONOCE NUESTRA MISIÓN ]
- "Mapa de calor de áreas del derecho" (grid, no circular) Un grid tipo tablero de ajedrez donde cada celda es un área del derecho y el brillo/color indica intensidad de cobertura de skills. Estética muy "cyber-terminal", encaja perfecto con tu paleta neón,
- "Radar/spider chart de "habilidades cubiertas" Un gráfico de radar con ejes tipo: Contratos, Compliance, Litigio, Propiedad Intelectual, Laboral, Societario — cada eje lleno según cuántas skills tienes en esa área. Comunica "cobertura" de forma visual e inmediata, y es fácil de entender aunque el usuario nunca haya visto un radar chart.
- "pasos que debes tener en cuenta al instalar una skill" como el flujo de onboarding
- Diagrama estructural: muestra qué entra, qué pasa por dentro y qué sale cuando una skill se ejecuta. / Cómo leerlo: / Documento del usuario y Base legal entran desde afuera — son las dos fuentes que alimentan a la skill. / Modelo de IA procesa esa información y genera un borrador de respuesta. / Ese borrador pasa por Validación (el chequeo de compliance), no como paso opcional sino como parte obligatoria del proceso interno — esto es clave para tu propuesta de valor, porque le muestra al abogado que no confías ciegamente en lo que genera el modelo. / Salida es el resultado final que recibe el usuario.
- Los 4 frentes (y por qué los agrupé así): / Prevención y detección (coral) — Debida diligencia/KYC, Prevención LA/FT, Monitoreo transaccional. El trabajo de "vigilar antes de que pase algo". / Gobierno y normativa (violeta) — Gobierno corporativo, Códigos de conducta, Gestión regulatoria. Las reglas del juego internas. / Datos y tecnología (azul) — Protección de datos, Seguridad de la información, Auditoría de IA. Este último es tu diferenciador más fuerte: casi ninguna legaltech habla de auditar el uso de IA como parte de compliance. / Riesgo y respuesta (verde-azulado) — Gestión de riesgo, Canal de denuncias, Respuesta a incidentes. Cuando algo ya pasó, qué haces.

## Stitch export (implementation reference)

- **Screen:** Home — Optimized Command Center (`04fa9ffa0d1f4b81817b4bdbe20d0709`), generator `polish_edit_theme_agent`, design system `Silk Dark`
- **HTML:** [`index.html`](index.html) — Stitch export, Tailwind CDN classes
- **CSS:** [`styles.css`](styles.css) — inline CSS extracted from the export
- **Tailwind theme:** [`tailwind.config.js`](tailwind.config.js) — color/typography theme extracted from the export
- **Stitch prompt:** In the dashboard view of the Home page {{DATA:SCREEN:SCREEN_14}}: 1. Move the Legaton/Chat launch box to be positioned directly below the "Done-For-You Integration" card. 2. Adjust the height of the central hero frame (the one with the title "Deploy Precision Intelligence" or similar neural branding) so that its total height matches the vertical span of the three modules/cards on the right side of the layout. Maintain the high-fidelity hacker aesthetic and galactic color palette.

> The Miro board is the final source of truth. Stitch HTML/CSS is an earlier implementation reference and may not include the latest Miro fix comments.
