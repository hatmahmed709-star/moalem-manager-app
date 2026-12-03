# DESIGN.md — نظام الواجهة

## Design intent
A refined Arabic school-administration tool: calm, authoritative, legible, and efficient. The interface should feel like a well-made digital school register, not a generic analytics dashboard.

## Existing visual truth to preserve
- Arabic RTL layout and Arabic school identity.
- Dynamic theme tokens set by the application: `--primary`, `--primary-2`, `--accent`, `--teal`.
- Sixteen user-selectable themes and dark mode.
- Gold class cards are an established, recognizable visual element.
- Existing specialized components for attendance, assessment, PDF, timetable, 5E plans, and print registers.
- Existing A4/A3 print layouts are separate from the interactive screen.

## Tokens and visual language
- Use the active theme variables; do not hard-code a replacement palette over user-selected themes.
- Primary: current theme's deep institutional color.
- Accent: current theme's gold/warm highlight.
- Teal: status and supporting emphasis.
- Surfaces: layered, lightly tinted surfaces with clear borders and restrained shadows.
- Radius: use a consistent medium radius; reserve larger radii for hero surfaces and bottom-sheet dialogs.
- Typography: retain the installed Arabic font stack. Establish hierarchy with weight, size, and line-height rather than adding external font dependencies.
- Spacing: consistent 4/8/12/16/24px rhythm; compact data tables remain compact.

## Components
- Header: stable, compact, high-contrast school identity; accessible icon controls.
- Main navigation: fixed, thumb-friendly targets, clear active state and labels.
- Cards: use for meaningful grouped information, not nested containers.
- Buttons: clear primary/secondary/danger hierarchy; minimum 44px touch target for main actions.
- Inputs: visible labels, clear focus ring, readable height, no placeholder-only labels.
- Status: communicate state with text and restrained color; never rely on color alone.
- Modals: retain current mobile bottom-sheet behavior and desktop centered dialog behavior.
- Tables: preserve horizontal scrolling on narrow screens and all print-specific table rules.

## Responsive and accessibility
- Mobile-first; no horizontal page overflow at 320px.
- Touch targets should be at least 44px where practical.
- Strong keyboard focus-visible states.
- Respect `prefers-reduced-motion`.
- Preserve semantic labels and ARIA attributes.
- Maintain readable contrast in every theme, including dark mode.

## Hard constraints
- Screen-only CSS changes must not alter print output.
- No changes to app.js behavior, localStorage keys/schema, authentication, Supabase configuration, Android bridge, calculations, or domain workflows in a visual refresh.
- Do not remove existing controls, features, themes, or labels without explicit approval.
