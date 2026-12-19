---
name: Lumina Tactile
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#464554'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#767586'
  outline-variant: '#c7c4d7'
  surface-tint: '#494bd6'
  primary: '#4648d4'
  on-primary: '#ffffff'
  primary-container: '#6063ee'
  on-primary-container: '#fffbff'
  inverse-primary: '#c0c1ff'
  secondary: '#4b5a9c'
  on-secondary: '#ffffff'
  secondary-container: '#a6b5fd'
  on-secondary-container: '#354585'
  tertiary: '#904900'
  on-tertiary: '#ffffff'
  tertiary-container: '#b55d00'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e1e0ff'
  primary-fixed-dim: '#c0c1ff'
  on-primary-fixed: '#07006c'
  on-primary-fixed-variant: '#2f2ebe'
  secondary-fixed: '#dde1ff'
  secondary-fixed-dim: '#b8c4ff'
  on-secondary-fixed: '#001354'
  on-secondary-fixed-variant: '#334282'
  tertiary-fixed: '#ffdcc5'
  tertiary-fixed-dim: '#ffb783'
  on-tertiary-fixed: '#301400'
  on-tertiary-fixed-variant: '#703700'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  headline-lg:
    fontFamily: Geist
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: JetBrains Mono
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  headline-lg-mobile:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  gutter: 16px
  margin: 24px
---

## Brand & Style
This design system translates the "hacker" precision of a dark-themed IDE into a bright, daylight environment using a sophisticated neomorphic style. The brand personality is professional, technical, and highly tactile, evoking the feeling of high-end lab equipment or a premium physical workstation.

The aesthetic utilizes **Neomorphism** and **Tactile** depth. UI elements appear to be molded from the surface itself, using soft, extruded light and dimensional shadows to indicate interactivity. The goal is to provide a sense of "physicality" to digital data, making complex technical workflows feel grounded and reliable.

## Colors
The palette is centered on a high-legibility "Indigo Precision" theme. 

- **Primary (#6366f1):** Used for critical focus points, active states, and primary actions. It provides the "hacker" edge against the soft background.
- **Surface (#e2e8f0):** This is the base color for all "extruded" elements. It must be a mid-tone grey to allow both white highlights and dark shadows to remain visible.
- **Background (#f8fafc):** A slightly cooler, brighter grey used for the base canvas to provide contrast against the tactile components.
- **Accents:** Use success (emerald), warning (amber), and error (rose) sparingly, maintaining a desaturated, professional tone.

## Typography
The typography balances modern interface design with technical utility. **Geist** is used for headlines to provide a sharp, clean, and contemporary look. **JetBrains Mono** is utilized for all body text and labels to reinforce the "hacker" precision and maintain high legibility for data-heavy views.

Maintain tight line-heights for a compact, information-dense display, but ensure letter-spacing is generous on labels to assist in rapid scanning of technical parameters.

## Layout & Spacing
The design system employs a **Fluid Grid** with strict 4px increments. This "atomic" spacing ensures that neomorphic shadows do not overlap awkwardly.

- **Desktop:** 12-column grid with 24px margins.
- **Tablet:** 8-column grid with 16px margins.
- **Mobile:** 4-column grid with 16px margins.

Spacing between related items (like a label and its input) should be `sm` (8px), while spacing between distinct functional groups should be `lg` (24px).

## Elevation & Depth
Depth is created through "dual-shadow" neomorphism. Instead of traditional shadows that cast "on top" of a surface, elements are treated as if they are pushed out from or into the background.

- **Extruded (Raised):** Use a top-left highlight (`#ffffff` at 80% opacity) and a bottom-right shadow (`#cbd5e1` at 100% opacity). Blur radius should be 1.5x the distance (e.g., 4px distance, 6px blur).
- **Inverted (Pressed):** Use an inner shadow. Top-left dark shadow and bottom-right light highlight to simulate a cavity.
- **Depth Levels:** 
    - Level 1 (Buttons/Inputs): 3px distance.
    - Level 2 (Cards/Modules): 6px distance.
    - Level 3 (Modals): 12px distance with an additional ambient soft blur.

## Shapes
The shape language is consistently "Soft-Technical." Elements use `rounded-md` (0.5rem) as the standard. This avoids the toy-like appearance of fully rounded corners while remaining softer and more tactile than sharp 90-degree angles. 

Interactive components like checkboxes use a slightly smaller radius (4px) to emphasize precision.

## Components
- **Buttons:** Primary buttons use the Indigo fill with a subtle "inner glow" highlight on the top edge. Secondary buttons are neomorphic "extruded" shapes with Indigo text.
- **Inputs:** Use the "Inverted" (pressed) depth style to indicate a field ready for data entry. Use the JetBrains Mono font for input text.
- **Chips:** Small, pill-shaped elements with `0.25rem` radius. Use high-contrast backgrounds for status (e.g., a bright indigo dot next to the text).
- **Cards:** Use Level 2 elevation. For a "hacker" feel, include a subtle 1px border in a slightly darker grey (`#cbd5e1`) to define the edge within the soft shadows.
- **Checkboxes/Radios:** These should appear "pressed" when unchecked and "pop out" with an indigo center when checked.
- **Data Tables:** Remove all vertical lines. Use subtle horizontal "wells" (inverted depth) for the header row to separate it from the scrollable content.