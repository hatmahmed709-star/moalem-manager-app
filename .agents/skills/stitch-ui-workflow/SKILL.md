---
name: stitch-ui-workflow
description: Use Google Stitch to design and refine the Arabic RTL interfaces of Moalem Manager, while preserving the existing vanilla HTML/CSS/JavaScript architecture and school workflows.
---

# Stitch UI workflow — مساعد المعلم

## Purpose
Use Google Stitch as a design-generation and design-review assistant. Stitch is not the application runtime and must not replace the existing source of truth.

## Required prerequisites
- The Stitch MCP server must be configured in the developer's user-level Codex configuration at https://stitch.googleapis.com/mcp.
- Authenticate with a Stitch API key or supported Google authentication. Keep credentials in environment variables or user-level configuration; never put them in this repository, prompts, screenshots, commits, or logs.
- If Stitch MCP tools are unavailable, stop and explain that the connection is not configured. Do not pretend to have generated a Stitch design.

## Project constraints — mandatory
- The application is an existing vanilla HTML/CSS/JavaScript project. Do not migrate it to React, React Native, Vue, Next.js, or another framework.
- Preserve Arabic RTL, Arabic school terminology, and the existing school identity.
- Preserve the active theme system (16 selectable themes), dark mode, current CSS variables, and the existing Arabic font stack.
- Treat the repository root DESIGN.md as the source of truth. Extend it only when the user approves a design-system change.
- Keep screen-only styling separate from print styling. Existing A4/A3 school registers and print layouts must not change as a side effect of UI work.
- Do not alter app.js business logic, data schemas/localStorage keys, grading calculations, attendance, timetable rules, authentication, Supabase, Android bridge, or offline behavior during a visual-only task.
- Do not remove controls, labels, tabs, themes, or capabilities.
- Use the term «التلميذ» in Arabic UI, not «الطلاب».
- Use Arabic-Indic numerals in educational/print outputs where the existing specification requires them.

## Workflow
1. Inspect the current page and relevant source files before proposing changes. Identify the page, viewport, existing interactions, and print-specific styles.
2. Read root DESIGN.md and relevant CSS. Do not invent a replacement visual language.
3. Discover Stitch MCP tools and the existing Stitch project before creating anything. Reuse an existing project when appropriate.
4. Before creating a new Stitch project, uploading a design system, or making a bulk change to existing Stitch screens, show the user a concise summary and wait for explicit approval.
5. Enhance the prompt with specific information architecture, page hierarchy, components, states, responsive behavior, accessibility, and Arabic RTL requirements. Reference the existing design system rather than duplicating or overriding it.
6. Generate or edit only the requested screen(s). Do not generate a whole replacement application.
7. Review the returned design and compare it with the existing app. Reject output that violates project constraints or introduces unsupported functionality.
8. Implement approved design changes in the existing HTML/CSS/JavaScript architecture. Prefer the screen-only layer and existing theme variables. Keep print styles unchanged unless explicitly requested.
9. Run repository checks and use agent-browser for a real browser smoke test when available. Inspect console errors, responsive layout, keyboard focus, and RTL rendering. Do not claim tests passed unless executed.
10. Summarize changed files, visual decisions, tests, and remaining manual checks.

## Security and privacy
- Use synthetic pupil/guardian data only.
- Never upload real pupil records, guardian contact details, school credentials, backups, OAuth tokens, or private documents to Stitch.
- Do not store Stitch API keys, authentication headers, or downloaded private assets in Git.
- Do not bypass authentication or access protected screens without explicit authorization.
