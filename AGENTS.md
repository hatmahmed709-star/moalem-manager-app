# AI Agent Instructions

## Browser automation

- Use `agent-browser` for real-browser UI inspection and interaction when the CLI is installed.
- Before first use in a session, load the version-matched core instructions with `agent-browser skills get core`; follow its snapshot/ref interaction workflow.
- For project setup and the manual smoke test, follow [docs/AGENT_BROWSER_AR.md](docs/AGENT_BROWSER_AR.md).
- Do not assume the CLI or Chrome is installed. If unavailable, report the prerequisite; do not silently install software or switch to another browser driver.
- Start the app with `npm run serve` and use `http://127.0.0.1:4173`.
- Use synthetic test data only. Never enter, export, screenshot, or persist real pupil, guardian, school-account, OAuth, or backup data during browser tests.
- Do not save browser auth state, cookies, tokens, passwords, or screenshots containing personal data in the repository or Git history.
- Do not bypass authentication or security controls. Authenticated testing requires an explicitly designated test account and user-provided approval.
- Browser actions must be read-only unless the task explicitly authorizes a test mutation. Restore any test data created during an authorized test.
- Capture console errors and screenshots when useful, but redact secrets and personal information before sharing artifacts.
- Do not claim a browser test passed unless the browser actually launched and the requested checks completed.

## Google Stitch design workflow

- Follow [docs/STITCH_SETUP_AR.md](docs/STITCH_SETUP_AR.md) and [.agents/skills/stitch-ui-workflow/SKILL.md](.agents/skills/stitch-ui-workflow/SKILL.md) for Stitch-related design work.
- Treat the repository root `DESIGN.md` as the visual source of truth. Preserve Arabic RTL, the 16 themes, dark mode, existing font stack, and print layouts.
- The application is vanilla HTML/CSS/JavaScript. Do not migrate it to React or React Native because a Stitch skill suggests those targets.
- Do not claim Stitch is connected or has generated a design unless Stitch MCP tools are actually available and the operation succeeds.
- Keep Stitch credentials in user-level configuration or environment variables; never commit API keys, OAuth secrets, or authentication headers.
- Use synthetic data only. Never upload real pupil/guardian records, credentials, backups, or private school documents to Stitch.
- Obtain explicit user approval before creating a new Stitch project, uploading a design system, or applying bulk changes to existing Stitch screens.
- Visual-only changes must not alter app logic, storage schemas, authentication, Supabase, Android bridge, or educational calculations. Keep screen-only CSS separate from print CSS.

## Semgrep security scanning

- Follow [docs/SEMGREP_SETUP_AR.md](docs/SEMGREP_SETUP_AR.md) for the repository's Semgrep workflow and report retrieval.
- Keep the initial scan advisory; review and triage findings before making the workflow blocking.
- Do not add Semgrep tokens or other secrets to the repository. The current Community Edition workflow needs no token.
- Do not auto-fix findings or change application behavior as part of a scan. Propose targeted fixes separately and preserve existing app logic, storage, authentication, Supabase, Android, and offline behavior.
- Treat Semgrep Community Edition as a first-pass static scan, not a complete security audit.

## Transitions.dev motion workflow

- Follow [the project-specific transitions skill](.agents/skills/transitions-dev/SKILL.md) and [Arabic integration notes](docs/TRANSITIONS_DEV_AR.md) before adding or changing interface motion.
- Use the installed reference snippets under `.agents/skills/transitions-dev/references/` only as implementation references; adapt them to the existing vanilla DOM and theme tokens.
- Keep new motion in `design-system.css` and scope it to `@media screen`; never modify print behavior for animation work.
- Preserve reduced-motion support, RTL, all themes, modal behavior, and the app's existing business logic.
- Run `npm test`, `./sync-assets.sh`, browser smoke tests, and the Android build where available. Never claim visual testing on a physical device without actually doing it.
