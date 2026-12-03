# Transitions.dev integration

This project uses selected motion patterns inspired by [Jakubantalik/transitions.dev](https://github.com/Jakubantalik/transitions.dev).

## Installed locally

- Agent guidance: `.agents/skills/transitions-dev/SKILL.md`
- Implemented patterns: modal open/close, toast open/close, notification badge, and existing tab-state transitions.
- Runtime styles live in `design-system.css`; application hooks are limited to toast and modal lifecycle classes in `app.js`.
- The upstream project documents 36 reusable patterns. This integration deliberately installs only the patterns that fit the current vanilla HTML/CSS/JavaScript interface.

## Compatibility and safeguards

- No framework or runtime dependency was added.
- Existing HTML structure, navigation, modal content, data storage, grading, attendance, timetable, authentication, and business logic remain unchanged.
- Motion is CSS-only except for toggling lifecycle classes on existing toast/modal elements.
- All motion is disabled for `prefers-reduced-motion: reduce`.
- Print styles are not changed; new motion declarations are scoped to `@media screen`.
- Existing theme variables and RTL positioning remain authoritative.

## Upstream

Source: https://github.com/Jakubantalik/transitions.dev

The upstream README states that transitions may be used and modified in personal and commercial projects, with the restriction that the library itself must not be redistributed as a competing transitions library or kit. The app integration uses selected patterns within this application only. See the upstream [LICENSE](https://github.com/Jakubantalik/transitions.dev/blob/main/LICENSE) and [terms](https://transitions.dev/terms.html).
