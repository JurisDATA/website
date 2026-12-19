# Blogs — DESIGN.md
- **Brand:** JurisDATA (Galactic / Cyber-Legal, dark mode based on dark blue)
- **Status:** Final page design in Miro, with fix comments where noted.
- **Miro board:** [Transformacion del derecho](https://miro.com/app/board/uXjVHByuwX8=/) — label `Blogs`
- **Miro final image:** resource `3458764518122848574` (widget `3458764680197739778`, canvas position 8967,-1134, size 1503×1600). Download it from the board via right-click → Download.

## Fix comments (Miro stickies near this page)
- None attached near this page in Miro (only the page label).

## Stitch source screens
- **Privacy Insights** — generator: `Silk`; HTML: `design/stitch/html/Privacy-Insights-26fb2ee1.html`
  - Prompt: A feed of privacy and AI blog articles. Each article card should look like a terminal window but with the 'Silk' soft-UI aesthetic—rounded corners, subtle shadows, and clean typography. Headlines: "The Ethics of GPT-4 in Litigation", "Data Sovereignty in 2024". Colors: Deep dark blue background, purple accents, teal text highlights.
- **Intelligence — JurisDATA Feed** — generator: `Silk Dark`; HTML: `design/stitch/html/Intelligence-JurisDATA-Feed-409078b3.html`
  - Prompt: Update the Intelligence / Blogs page (from {{DATA:SCREEN:SCREEN_35}}): 1. Grid Layout: Show a total of 6 blog boxes/cards. These boxes should NOT have images.  2. Lower Section: Below the 6 blog cards, include 3 square terminal-style boxes (similar in design to the 'LIVE_LOG: PRIVACY_WATCH' box in SCREEN_35). 3. Ensure consistent JurisDATA branding and use the updated shell navigation.
- **Intelligence — Filtered Feed** — generator: `Silk Dark`; HTML: `design/stitch/html/Intelligence-Filtered-Feed-a36bc362.html`
  - Prompt: Add a high-tech search input and a category dropdown filter (e.g., 'All Intelligence', 'Regulation', 'AI Ethics', 'Data Privacy') above the blog grid. Maintain the dark hacker aesthetic with monospace fonts and glow effects. Keep the 6-card grid and the 3 terminal monitors at the bottom.
- **Intelligence — Categories** — generator: `Silk Dark`; HTML: `design/stitch/html/Intelligence-Categories-86f1a30f.html`
  - Prompt: A 'Topics' or 'Categories' overview page for the blog hub. Display categories like AI Compliance, Prompt Engineering, Data Sovereignty, and Algorithmic Audit as high-fidelity cards with descriptions and 'Explore' links. Use a dense, information-rich layout consistent with the JurisDATA Intelligence aesthetic.
- **Intelligence — Post Detail** — generator: `Silk Dark`; HTML: `design/stitch/html/Intelligence-Post-Detail-b4b1deda.html`
  - Prompt: A detailed blog post template for a "Classified Briefing" on the EU AI Act. Include a hero section with a subtitle 'Regulatory Update', metadata sidebars (Timestamp, Origin Node, Risk Level), a main reading area with terminal-style code snippets for legal extracts, and a 'Related Intelligence' footer. Maintain the immersive dark terminal aesthetic.

## Shared brand and tokens
Use `design/brand/DESIGN.md`, `design/brand/tokens.json`, and `design/brand/theme.css`.
