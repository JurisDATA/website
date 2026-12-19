# Legaton — Home (final) — DESIGN.md
- **Brand:** JurisDATA (Galactic / Cyber-Legal, dark mode based on dark blue)
- **Status:** Final page design in Miro, with fix comments where noted.
- **Miro board:** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Legaton`
- **Miro final image:** resource `3458764518122864227` (widget `3458764680197004496`, canvas position 8793,-5146, size 1600×1360). Download it from the board via right-click → Download.

## Fix comments (Miro stickies near this page)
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

## Stitch source screens
- **Legaton — AI Agent Command** — generator: `Silk Dark`; HTML: `design/stitch/html/Legaton-AI-Agent-Command-7e745827.html`
  - Prompt: 'Legaton' AI Agent Chat interface. A high-tech chat environment where lawyers collaborate with agents. Sidebar for 'Active Sessions' and 'Templates'. Main area is a terminal-style chat interface with a document preview panel on the right where agents draft contracts or compliance reports in real-time. Use monospace fonts for logs and code, clean sans-serif for UI. Glowing teal accents for active agent activity. Menti…
- **Home — Neural Command Center** — generator: `Silk Dark`; HTML: `design/stitch/html/Home-Neural-Command-Center-115ff4e2.html`
  - Prompt: Create the "Home" page (formerly Dashboard).  - Content: Focus on "Skills for AI".  - Value Proposition: Include two paths: "Customizable by User" (Free) and "Done-for-you" (Paid). - Messaging: Address pains (e.g., regulatory complexity, AI hallucinations) and solutions (precision neural patterns, automated compliance).  - Advantages: List benefits like speed, accuracy, and legal safety. - Style: Minimalist hacker ae…
- **Home — Optimized Command Center** — generator: `Silk Dark`; HTML: `design/stitch/html/Home-Optimized-Command-Center-04fa9ffa.html`
  - Prompt: In the dashboard view of the Home page {{DATA:SCREEN:SCREEN_14}}: 1. Move the Legaton/Chat launch box to be positioned directly below the "Done-For-You Integration" card. 2. Adjust the height of the central hero frame (the one with the title "Deploy Precision Intelligence" or similar neural branding) so that its total height matches the vertical span of the three modules/cards on the right side of the layout. Maintai…
- **Home — Refined Command Center** — generator: `Silk Dark`; HTML: `design/stitch/html/Home-Refined-Command-Center-da52ca7f.html`
  - Prompt: Refine the Home dashboard: 1. Keep the left navigation sidebar as it is. 2. In the central hero section, style the graphic around the "99.9% accuracy" percentage to be a bold, lilac-colored circular/pie-chart element. 3. Remove the entire "ACTIVE_WORKSPACES" section from the bottom of the page. 4. Ensure the layout remains balanced and the central content is well-aligned.
- **Home — Neural Command Center (Dashboard-Style)** — generator: `Silk Dark`; HTML: `design/stitch/html/Home-Neural-Command-Center-Dashboard-Style-83e792d7.html`
  - Prompt: Restructure this Home page to look more like the dashboard layout from {{DATA:SCREEN:SCREEN_19}}. It should feel like a "Neural Command Center" pilot interface but keep the home-specific content: the two-tier service model (Customizable/Free vs. Done-For-You/Premium), the Pains & Solutions sections, and the core value proposition for AI skills. Use the central data visualization and terminal-style feed from the dashb…
- **Neural Command Center** — generator: `Silk Dark`; HTML: `design/stitch/html/Neural-Command-Center-dc58a695.html`
  - Prompt: "Counselor Home" renamed to "Neural Command Center".  Layout: A large "Knowledge Matrix" grid.  Left panel: Live terminal feed of "AI Regulation Updates" and "Privacy Breaches".  Center: Compliance health score (92% Matrix Synced) with glowing radial charts.  Right: Quick-access "Skillforge" highlights for lawyers.  Style: Recessed dark containers with electric purple glow borders. Monospace font for data points.
- **Counselor Home** — generator: `Silk`; HTML: `design/stitch/html/Counselor-Home-ba149cfd.html`
  - Prompt: A high-tech, neomorphic dashboard for a lawyer. Hero section: "Welcome, Counselor." featuring quick stats on privacy news and AI updates. A section for "Trending in Privacy" with cards. A "Your Skills" progress bar. Dark blue background with soft purple 'extruded' elements. Minimalist icons in teal (verdeazul).

## Shared brand and tokens
Use `design/brand/DESIGN.md`, `design/brand/tokens.json`, and `design/brand/theme.css`.
