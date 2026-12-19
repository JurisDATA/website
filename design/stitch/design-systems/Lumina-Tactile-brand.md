## Brand & Style
This design system translates the "hacker" precision of a dark-themed IDE into a bright, daylight environment using a sophisticated neomorphic style. The brand personality is professional, technical, and highly tactile, evoking the feeling of high-end lab equipment or a premium physical workstation.

The aesthetic utilizes **Neomorphism** and **Tactile** depth. UI elements appear to be molded from the surface itself, using soft, extruded light and dimensional shadows to indicate interactivity. The goal is to provide a sense of "physicality" to digital data, making complex technical workflows feel grounded and reliable.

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

## Components
- **Buttons:** Primary buttons use the Indigo fill with a subtle "inner glow" highlight on the top edge. Secondary buttons are neomorphic "extruded" shapes with Indigo text.
- **Inputs:** Use the "Inverted" (pressed) depth style to indicate a field ready for data entry. Use the JetBrains Mono font for input text.
- **Chips:** Small, pill-shaped elements with `0.25rem` radius. Use high-contrast backgrounds for status (e.g., a bright indigo dot next to the text).
- **Cards:** Use Level 2 elevation. For a "hacker" feel, include a subtle 1px border in a slightly darker grey (`#cbd5e1`) to define the edge within the soft shadows.
- **Checkboxes/Radios:** These should appear "pressed" when unchecked and "pop out" with an indigo center when checked.
- **Data Tables:** Remove all vertical lines. Use subtle horizontal "wells" (inverted depth) for the header row to separate it from the scrollable content.