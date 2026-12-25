# Codex Functional QA & Issue Reporter

## Scope

Build a solo, open source tool for functional browser QA. Use Playwright for end to end checks, UI and accessibility checks, responsive layouts, and collection of console errors and failed requests during ordinary page use. Generate structured bug reports in Markdown and JSON.

The case study is https://hms-medico-77w5.vercel.app/#overview. Use only authorized targets and ordinary user interactions. Keep checks read only on the case study. Do not create, edit, delete, or submit patient, clinical, billing, or other records. Use a local fixture for workflows requiring writes. Avoid collecting patient details, request bodies, credentials, or session data. Redact sensitive values from logs and screenshots before saving or sharing them.

## Repository layout

- `qa-runner/` holds Playwright checks, browser configuration, and sanitized run results.
- `reporter/` converts findings into validated Markdown and JSON case files.
- `dashboard/` displays cases and the evidence pack and is deployable to Vercel.
- `docs/` contains the plan, decisions, and evidence pack.
- `.github/workflows/` contains the scheduled and push workflows.

## Coding standards

Use TypeScript for application code. Keep modules small and typed, with explicit inputs and outputs. Separate browser checks from report formatting and UI rendering. Use stable accessible locators, bounded waits, and clear failure messages. Keep target URLs and timeouts configurable. Document setup and commands as features are added. Keep generated artifacts free of private data. Include focused tests for behavior and report schemas when implementation begins.

## Git commits

Prefix every commit with its lifecycle stage: `[understand]`, `[plan]`, `[design]`, `[build]`, `[test]`, `[review]`, `[deploy]`, or `[automate]`. Use a short imperative subject. Keep each commit focused on one reviewable change.

## Model and reasoning effort

Use Low for routine templates and boilerplate UI. Use Medium for ordinary feature work, documentation, and straightforward checks. Use High for architecture, flaky test root cause analysis, and triage logic. Record the actual model and effort when available. Mark unavailable details as unknown rather than guessing.

## Evidence pack

After every milestone, update `docs/CODEX_EVIDENCE_PACK.md` with the lifecycle stage, task, model, reasoning effort, rationale, and commit hash. Record the real hash after committing and include it in the next evidence update. Use `Pending` until the hash exists. Record limitations and unresolved findings alongside the relevant entry. Never include private data in evidence.

## Approval boundaries

Complete Stages 1 and 2 as documentation. Wait for user approval of this file and the plan before starting Stage 3 or writing application code.
