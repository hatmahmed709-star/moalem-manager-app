---
name: transitions-dev
description: Apply restrained, accessible CSS motion to the existing vanilla HTML/CSS/JavaScript teacher-management app. Use for modal open/close, toast notifications, notification badges, tabs, page transitions, form feedback, and motion audits.
---

# Transitions.dev — project integration skill

Use the upstream patterns from https://github.com/Jakubantalik/transitions.dev as design references, but adapt them to this repository's existing DOM and CSS architecture. Do not copy the full upstream library into the app.

## Project rules

- Keep the app vanilla HTML/CSS/JavaScript. Do not introduce React, Framer Motion, GSAP, or a runtime package for these effects.
- Keep all visual motion in `design-system.css`, scoped to `@media screen`. Do not change print rules.
- Preserve RTL, all 16 themes, dark mode, mobile bottom-sheet dialogs, desktop centered dialogs, and the current app structure.
- Preserve app behavior and data contracts. Do not change localStorage keys, data schemas, grading, attendance, timetable, authentication, Supabase, Android bridge, or offline behavior for a motion-only change.
- Prefer 150–350ms durations and restrained easing. Avoid distracting bounce, 3D tilt, continuous shimmer, or decorative movement in classroom workflows.
- Every animation/transition must respect `prefers-reduced-motion: reduce`.
- Use `textContent` for text inserted by motion hooks; do not introduce unsafe HTML interpolation.
- Keep Android and Desktop generated assets synchronized through `./sync-assets.sh`.

## Installed patterns and implementation

1. **Modal open/close** — add `is-open` on the next animation frame after insertion; on close add `is-closing`, set `aria-hidden`, and remove after the short close duration. Do not clear the modal root immediately.
2. **Toast open/close** — append with `t-toast`, add `is-open` on the next animation frame, remove the open class at timeout, then remove the node after its close transition.
3. **Notification badge** — animate only the visible badge. Never move or shake the bell trigger itself.
4. **Tabs** — retain the existing tabs DOM and active-state behavior; animate color/background/border/shadow and a restrained press state. Do not add the upstream sliding-pill markup unless a dedicated segmented-control component is introduced.
5. **Page transitions** — use only when route rendering can preserve focus, scroll, and reduced-motion behavior; avoid delaying navigation or adding duplicate screen content.
6. **Validation feedback** — use a short localized shake only for an actual invalid submission, not on every field update.

Reference snippets adapted for this app:
- [Notification badge](./references/03-notification-badge.md)
- [Modal](./references/06-modal.md)
- [Tabs](./references/16-tabs-sliding.md)
- [Toast](./references/22-toast.md)

## Workflow

For each requested motion change:
1. Inspect the existing markup, lifecycle, CSS cascade, and print styles.
2. Choose one matching pattern; prefer the lightest motion that communicates state.
3. Implement CSS in `design-system.css`; add only minimal lifecycle classes to existing JS.
4. Keep the change mirrored through `sync-assets.sh`.
5. Run `npm test`, browser smoke tests, and Android build where configured.
6. Report exactly which transitions were implemented and any unimplemented patterns.

Never claim a visual interaction was tested on a physical device unless it was.
