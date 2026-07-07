---
name: Modern Egyptian Luxury
colors:
  surface: '#fff8f3'
  surface-dim: '#e1d9d0'
  surface-bright: '#fff8f3'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#fbf2e9'
  surface-container: '#f5ede4'
  surface-container-high: '#efe7de'
  surface-container-highest: '#e9e1d8'
  on-surface: '#1e1b16'
  on-surface-variant: '#4e4639'
  inverse-surface: '#34302a'
  inverse-on-surface: '#f8efe6'
  outline: '#7f7667'
  outline-variant: '#d1c5b4'
  surface-tint: '#775a19'
  primary: '#775a19'
  on-primary: '#ffffff'
  primary-container: '#c5a059'
  on-primary-container: '#4e3700'
  inverse-primary: '#e9c176'
  secondary: '#5f5e5e'
  on-secondary: '#ffffff'
  secondary-container: '#e2dfde'
  on-secondary-container: '#636262'
  tertiary: '#006b5e'
  on-tertiary: '#ffffff'
  tertiary-container: '#58b5a5'
  on-tertiary-container: '#00433b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdea5'
  primary-fixed-dim: '#e9c176'
  on-primary-fixed: '#261900'
  on-primary-fixed-variant: '#5d4201'
  secondary-fixed: '#e5e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1c1b1b'
  on-secondary-fixed-variant: '#474746'
  tertiary-fixed: '#97f3e2'
  tertiary-fixed-dim: '#7ad7c6'
  on-tertiary-fixed: '#00201b'
  on-tertiary-fixed-variant: '#005047'
  background: '#fff8f3'
  on-background: '#1e1b16'
  surface-variant: '#e9e1d8'
typography:
  display-lg:
    fontFamily: ebGaramond
    fontSize: 48px
    fontWeight: '500'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-md:
    fontFamily: ebGaramond
    fontSize: 36px
    fontWeight: '500'
    lineHeight: 44px
  headline-lg:
    fontFamily: ebGaramond
    fontSize: 32px
    fontWeight: '400'
    lineHeight: 40px
  headline-lg-mobile:
    fontFamily: ebGaramond
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 36px
  title-lg:
    fontFamily: hankenGrotesk
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: 0.01em
  body-lg:
    fontFamily: hankenGrotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: hankenGrotesk
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: hankenGrotesk
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 8px
  container-padding: 32px
  gutter: 24px
  sidebar-width: 280px
  max-content-width: 1440px
---

## Brand & Style
This design system translates the monumental scale and refined craftsmanship of ancient Egyptian architecture into a contemporary high-end hospitality ERP. The brand personality is **authoritative, timeless, and impeccably hospitable**. It avoids generic "admin" aesthetics in favor of a curated, editorial experience that feels more like a luxury concierge dashboard than a data-entry tool.

The visual style is a sophisticated blend of **Minimalism** and **Neo-Classical** design. It utilizes heavy whitespace to evoke the vastness of limestone halls, punctuated by precise, high-contrast accents of gold and granite. The emotional response should be one of calm control and premium exclusivity.

## Colors
The palette is derived from natural Egyptian elements:
- **Pharaoh Gold (#C5A059):** Used sparingly for primary actions, active states, and ornamentation. It represents light and value.
- **Stone White / Limestone (#F7F3EB):** The primary canvas. This off-white provides warmth and reduces the clinical feel of pure white.
- **Black Granite (#1A1A1A):** Used for navigation and high-contrast text. It provides the grounding "weight" to the layout.
- **Egyptian Emerald (#00796B):** Reserved for success states and growth indicators.
- **Crimson (#B71C1C):** Used for critical errors and high-priority alerts.

Colors should be applied in a 60-30-10 ratio: 60% Stone White, 30% Granite (sidebar/text), and 10% Gold (accents).

## Typography
The typographic hierarchy relies on a high-contrast pairing:
- **EB Garamond** is used for page titles and large displays. It brings an intellectual, historical, and luxurious tone to the interface.
- **Hanken Grotesk** handles all functional UI elements, body copy, and data. It is modern, sharp, and highly legible, ensuring the ERP remains a productive tool.

Use uppercase labels with slight letter-spacing for headers within cards and sidebar menus to maintain an "architectural" feel.

## Layout & Spacing
The layout follows a **Fixed-Fluid Hybrid** model. The sidebar remains fixed at 280px, while the content area utilizes a 12-column fluid grid with a maximum cap at 1440px to ensure readability on ultra-wide monitors.

**Rhythm:**
- Use a strictly 8px-based spacing system. 
- **Desktop:** 32px outer margins, 24px gutters.
- **Tablet:** 24px outer margins, 16px gutters.
- **Mobile:** 16px outer margins, 12px gutters.

Large sections should be separated by generous "Limestone" whitespace (64px+) to prevent the dense, claustrophobic feel common in enterprise software.

## Elevation & Depth
Depth is communicated through **Tonal Layering** rather than traditional drop shadows.
- **Level 0 (Background):** Limestone (#F7F3EB).
- **Level 1 (Cards/Content):** Pure White (#FFFFFF).
- **Level 2 (Modals/Popovers):** Pure White with a very soft, high-diffusion gold-tinted shadow (10% opacity) or a 1px Gold border.

**Backdrop Blurs:** Use subtle blurs on top-level navigation bars when scrolling to maintain a "Glassmorphism" hint that feels like polished alabaster.
**Patterns:** Apply a subtle, low-opacity geometric lotus pattern (SVG) to the Black Granite sidebar and the background of empty states to reinforce the cultural narrative without distracting from data.

## Shapes
The shape language is **precise and architectural**. While corners are not perfectly sharp (to maintain a touch of hospitality softness), they are strictly controlled. 
- Standard UI elements use a **4px** (soft) radius.
- Larger cards and containers use an **8px** (rounded-lg) radius.
- Buttons should never be fully pill-shaped; they should remain rectangular with soft corners to feel authoritative.

## Components
- **Sidebar:** Solid #1A1A1A background. Active states use a vertical 4px Pharaoh Gold bar on the left edge and Gold text. Sub-menus should have a subtle indentation.
- **Buttons:** 
  - *Primary:* Pharaoh Gold background with White text.
  - *Secondary:* Black Granite background with Gold text.
  - *Ghost:* No background, 1px Gold or Granite border.
- **Cards:** White background. Instead of heavy shadows, use a 1px border that transitions from Pharaoh Gold at the top-left to transparent at the bottom-right.
- **Inputs:** Underlined style for a "written ledger" feel. The label sits above in Hanken Grotesk (Uppercase, Label-MD). On focus, the underline thickens and changes to Gold.
- **Chips/Status:** Small, square-ish corners. Use low-saturation versions of Emerald and Crimson with high-saturation text for high-end legibility.
- **Data Tables:** No vertical borders. Horizontal borders should be 1px Stone White (#F7F3EB). Header row should be Black Granite with Gold text.