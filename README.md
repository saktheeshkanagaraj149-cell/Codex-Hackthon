# Codex Functional QA & Issue Reporter

An open source workspace for turning browser QA observations into structured bug reports. Run Playwright checks, export validated Markdown and JSON cases, and explore the results in a React dashboard.

The Medico case study uses read only navigation at [Medico Overview](https://hms-medico-77w5.vercel.app/#overview). The runner captures console and request failures, accessibility findings, navigation problems, and horizontal overflow across desktop and mobile viewports.

## Live Demo & CI Proof

- [Live Dashboard](https://codex-hackthon-umber.vercel.app/#overview)
- [Verified GitHub Actions Run](https://github.com/saktheeshkanagaraj149-cell/Codex-Hackthon/actions/runs/51832110486)

## Architecture

| Directory | Purpose |
| --- | --- |
| `qa-runner/` | Playwright browser checks and axe-core accessibility scans |
| `reporter/` | Schema validation and Markdown and JSON exports |
| `schemas/` | Case file JSON Schema |
| `reports/` | Generated summary, cases, and masked screenshots |
| `dashboard/` | React, Vite, and Tailwind report viewer |
| `tests/` | Node test runner checks for reports and dashboard sync |
| `docs/` | Design, roadmap, review notes, and evidence |

## Quickstart

Use Node.js 22.12.0 or newer. From the repository root, install dependencies and Chromium.

```sh
npm ci
npx playwright install chromium
npm ci --prefix dashboard
```

Run the tests, generate a fresh report, and sync the dashboard.

```sh
npm test
npm run qa
npm run sync-dashboard
npm run dev --prefix dashboard
```

The default target is Medico. Set `QA_TARGET_URL` to an authorized target with the same workspace routes. For other page initialization signals, set `QA_READY_SELECTOR` to a visible element that appears when the workspace is ready. The Medico target uses its `Student Workspace` indicator.

Build the dashboard with `npm run build --prefix dashboard`. Vercel uses the repository root and `vercel.json` to install, sync, and build the static viewer. Review generated files before publishing them.

## Automation

The GitHub Actions workflow runs on pushes to `main`, pull requests, Mondays at 03:00 UTC, and manual dispatch. Manual runs accept an authorized target URL and a readiness selector. Repository variables `QA_TARGET_URL` and `QA_READY_SELECTOR` can supply defaults. Each successful sweep uploads `reports/` and adds category totals to the job summary.

## Project records

- [Agent instructions](AGENTS.md)
- [Codex Evidence Pack](docs/CODEX_EVIDENCE_PACK.md)
- [Four week plan](docs/4_WEEK_PLAN.md)
- [Architecture design](docs/DESIGN.md)
- [Stage 6 review](docs/REVIEW.md)
- [Earlier case study notes](docs/CASE_STUDY_NOTES.md)
