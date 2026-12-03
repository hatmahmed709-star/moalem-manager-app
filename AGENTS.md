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
