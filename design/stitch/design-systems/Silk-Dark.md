---
name: Silk Dark
colors:
  surface: '#121222'
  surface-dim: '#121222'
  surface-bright: '#38374a'
  surface-container-lowest: '#0c0c1d'
  surface-container-low: '#1a1a2b'
  surface-container: '#1e1e2f'
  surface-container-high: '#29283a'
  surface-container-highest: '#333345'
  on-surface: '#e3e0f8'
  on-surface-variant: '#cfc2d6'
  inverse-surface: '#e3e0f8'
  inverse-on-surface: '#2f2f40'
  outline: '#988d9f'
  outline-variant: '#4d4354'
  surface-tint: '#ddb7ff'
  primary: '#ddb7ff'
  on-primary: '#490080'
  primary-container: '#b76dff'
  on-primary-container: '#400071'
  inverse-primary: '#842bd2'
  secondary: '#4fdbc8'
  on-secondary: '#003731'
  secondary-container: '#04b4a2'
  on-secondary-container: '#003f38'
  tertiary: '#4ae176'
  on-tertiary: '#003915'
  tertiary-container: '#00a74b'
  on-tertiary-container: '#003111'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#f0dbff'
  primary-fixed-dim: '#ddb7ff'
  on-primary-fixed: '#2c0051'
  on-primary-fixed-variant: '#6900b3'
  secondary-fixed: '#71f8e4'
  secondary-fixed-dim: '#4fdbc8'
  on-secondary-fixed: '#00201c'
  on-secondary-fixed-variant: '#005048'
  tertiary-fixed: '#6bff8f'
  tertiary-fixed-dim: '#4ae176'
  on-tertiary-fixed: '#002109'
  on-tertiary-fixed-variant: '#005321'
  background: '#121222'
  on-background: '#e3e0f8'
  surface-variant: '#333345'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '800'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  mono-label:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  mono-data:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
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
  margin-mobile: 16px
  margin-desktop: 32px
  container-max: 1440px
---

## Brand & Style
The design system embodies a "Cyber-Legal" aesthetic—a fusion of high-stakes litigation and terminal-grade technology. The brand personality is authoritative, precise, and intellectually elite. It targets a sophisticated audience that values data density and technical transparency.

The style moves away from traditional soft neomorphism toward "Recessed Cyber-Ink." UI elements appear etched into the dark void of the interface or defined by radioactive, neon-sharp outlines. It balances the raw, unrefined energy of **Brutalism** with the polished precision of **Corporate Modernism**. The emotional response should be one of absolute control, security, and high-velocity intelligence.

## Colors
The palette is rooted in a "Galactic Black" foundation to ensure maximum contrast for glowing accents. 

- **Primary (Electric Purple):** Used for interactive triggers, primary actions, and high-importance data highlights.
- **Secondary (Teal):** Used for analytical data, information hierarchy, and secondary navigation.
- **Tertiary (Terminal Green):** Reserved exclusively for success states, active connections, and "System Go" indicators.
- **Neutral (Midnight Navy):** The core surface color for cards and containers, providing a subtle lift from the pure black background.

Backgrounds utilize a "Deep Void" strategy where the lowest layer is #050505, and recessed areas (like input fields or code blocks) drop further into #020203.

## Typography
Typography is a dual-engine system. **Plus Jakarta Sans** provides a modern, legible, and authoritative voice for prose, headlines, and interface labels that require quick scanning.

**JetBrains Mono** is the "Technical Overlay." It is used for meta-data, timestamps, legal citations, and system status readouts. All labels should be in JetBrains Mono to reinforce the "Hacker Tech" vibe. Headlines use tight letter-spacing and heavy weights to command the screen, while body copy maintains generous line heights for readability in low-light environments.

## Layout & Spacing
The layout philosophy is based on **High-Density Utility**. It utilizes a 12-column fluid grid for desktop and a 4-column grid for mobile. 

Spacing follows a strict 4px base unit to ensure technical alignment. High-density views (dashboards, document lists) should use "Compact" spacing (8px-12px gutters), while editorial or marketing pages use "Expansive" spacing (24px+). Elements should be grouped in clear modular blocks with thin, high-contrast borders to define separation rather than relying on whitespace alone.

## Elevation & Depth
In this design system, depth is inverted. Instead of objects casting shadows onto a floor, the floor is "cut into."

- **Recessed Surfaces:** Input fields and secondary containers use an inner shadow (`inset`) to appear carved into the Midnight Navy surface.
- **Cyber-Ink Outlines:** Hierarchy is defined by 1px borders. Primary elements use a `0.5px` solid Electric Purple border with a subtle `2px` outer glow (drop-shadow) of the same color. 
- **Backdrop Blurs:** Modals and overlays use a heavy backdrop blur (20px) with a 60% opacity Midnight Navy tint, making them feel like heavy glass panels floating over the terminal.
- **No Traditional Shadows:** Avoid fuzzy black shadows. Depth is achieved via color luminosity and border intensity.

## Shapes
Shapes are "Soft-Industrial." We avoid fully sharp corners to prevent a dated 90s look, opting instead for a precise 0.25rem (4px) radius. This provides just enough curvature to feel engineered rather than accidental.

Interactive elements like buttons or tags may use a **Chamfered Look** (simulated via 1px borders) where corners feel intentionally clipped. Larger containers use the standard 4px radius, while special "System Notifications" may use 0px sharp corners to signal urgency.

## Components
- **Buttons:** Primary buttons are solid Electric Purple with black text. Secondary buttons are transparent with a 1px Teal border and Teal JetBrains Mono text. 
- **Input Fields:** These must appear "Recessed." Use the `#020203` background with an inner shadow and a bottom-only 2px accent line that glows when focused.
- **Chips/Tags:** Monospaced text inside a subtle Navy capsule. Use the Terminal Green for "active" or "verified" tags.
- **Cards:** No shadows. Use a 1px border (#1a1a2e). Headers within cards should have a subtle horizontal rule separating them from content.
- **Data Tables:** High density. Use zebra-striping with #0a0a1a and #050505. Vertical borders are omitted; only horizontal dividers in low-opacity Teal are used.
- **The "Terminal" Block:** A specific component for log outputs or legal clauses using a dark recessed background, JetBrains Mono text, and a blinking cursor effect.