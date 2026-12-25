# Four Week Execution Plan

## Goal and boundaries

Deliver a functional QA runner, structured issue reporter, and live dashboard for authorized web applications. Use https://hms-medico-77w5.vercel.app/#overview as a read only case study. Use local fixtures for write workflows and controlled failures. The prior README observations are candidates for follow up, not confirmed root causes.

## Proposed architecture

| Module | Responsibility | Output |
| --- | --- | --- |
| `qa-runner/` | Playwright navigation, search and filter checks, accessibility checks, viewport checks, and sanitized console and request failure capture | Structured run results with check ID, URL, viewport, and evidence references |
| `reporter/` | Validate and normalize findings, assign a documented severity, deduplicate by check and page, and render cases | Matching Markdown and JSON files with title, severity, impact, safe reproduction steps, and suggested fix |
| `dashboard/` | Read generated case files and the evidence pack, display case details, and filter by severity | Lightweight web UI deployable to Vercel |
| `docs/` | Maintain scope, decisions, milestones, and evidence | Reviewable project documentation |
| `.github/workflows/` | Run the suite on a schedule or push and publish fresh case artifacts | Repeatable workflow runs and downloadable case files |

The runner passes typed results to the reporter. The dashboard consumes generated files through a documented schema. Keep target settings configurable and sanitize evidence before persistence. Use a local fixture to reproduce issues that require mutations.

## Week 1 — Understand, Plan, Design

1. **Understand** — Document user goals, authorized scope, read only boundaries, and known observations.
2. **Plan** — Review this roadmap and `AGENTS.md` with the owner. Obtain approval before Stage 3.
3. **Design** — Define result and case schemas, severity criteria, module interfaces, fixture strategy, and dashboard views.

Milestone: Approved scope and a reviewed design with example case data.

## Week 2 — Build

4. **Build** — Implement the Playwright runner and configurable checks for navigation, search, filters, accessibility, responsive layouts, and ordinary console and request failures. Implement Markdown and JSON exports and the initial dashboard with severity filters and reproduction steps.

Milestone: A local run produces matching case files that the dashboard can display.

## Week 3 — Test, Review

5. **Test** — Add fixture based tests for the runner, report schema, deduplication, and dashboard filters. Exercise the case study through read only interactions and record limits and intermittent results.
6. **Review** — Triage findings, verify safe reproduction steps, review accessibility and viewport behavior, and resolve documentation gaps. Update the evidence pack.

Milestone: Reviewed cases and repeatable checks with documented results.

## Week 4 — Deploy, Automate

7. **Deploy** — Publish the dashboard to Vercel with generated, sanitized Markdown and JSON cases. Confirm severity filters, reproduction steps, and the evidence pack are visible on the live site.
8. **Automate** — Add a GitHub Actions workflow for scheduled runs and pushes. Generate fresh case files and retain them as workflow artifacts. Define how reviewed cases reach the deployed dashboard and document the process.

Milestone: Live Vercel dashboard and a working GitHub Actions workflow that generates fresh cases. Record the deployment URL and workflow run in the evidence pack.

## Current gate

Stages 1 and 2 are ready for review. Stage 3 and application implementation wait for owner approval.
