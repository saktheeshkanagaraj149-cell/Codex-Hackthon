# Stage 3 Design

## Overview

The runner produces structured observations, the reporter turns findings into case files, and the dashboard presents the generated files and evidence pack. Keep these modules independently usable. This design covers functional browser QA for authorized sites. The Medico case study uses read only interactions. Exercise record changes only on local fixtures.

## Case file contract

`schemas/case-file.schema.json` defines the JSON Schema using draft 2020-12. All fields are required. Empty error arrays mean no captured errors for that case. `screenshotPath` is null when no safe screenshot is available.

| Field | Meaning |
| --- | --- |
| `id` | Stable identifier beginning with `QA-` |
| `title` | Short description of observed behavior |
| `severity` | Critical, high, medium, or low, stored in lowercase |
| `category` | One of `ui`, `console`, `network`, `a11y`, or `responsive` |
| `targetUrl` | HTTP or HTTPS page URL, including a route fragment when useful |
| `viewport` | Positive integer width and height in CSS pixels |
| `reproSteps` | Ordered, safe steps that reproduce the behavior |
| `consoleErrors` | Array of level and message pairs |
| `networkFailures` | Array of URL, method, status, and error. Status or error must identify the failure |
| `screenshotPath` | Relative path to a sanitized image, or null |
| `timestamp` | ISO 8601 date and time with timezone |

Validate cases with a JSON Schema validator that checks URI and date-time formats. The reporter also checks that screenshot paths remain inside the output directory and strips sensitive URL parameters and private values before export. Use a stable ID derived from the check, route, viewport, and normalized finding. Keep report timestamps separate from the ID.

## QA runner

Use Playwright with a configurable base URL, bounded timeouts, and desktop and mobile projects. Start at `https://hms-medico-77w5.vercel.app/#overview`. Follow visible navigation links to permitted workspace pages. Use accessible locators and assert that the expected heading and content appear. Limit exploration to the configured routes and read only interactions. Use local fixtures for forms and state changes.

Attach console and request listeners before navigation. Collect console errors and warnings, failed requests, and HTTP responses with error status. Capture only sanitized messages, methods, URLs, and status codes. Exclude request and response bodies, credentials, and patient data. Record timeouts with the check ID and route. Avoid treating a single timeout as a confirmed defect without a repeat check.

Run axe-core against each loaded page and map relevant violations to `a11y` findings. Check desktop and mobile layouts for horizontal overflow, obscured controls, and usable navigation. Save screenshots only after sanitization, or omit them when private data cannot be removed. Emit raw results with check ID, route, viewport, expected and observed behavior, evidence, and reproduction steps.

## Reporter

Read raw Playwright results and normalize each finding. Assign severity based on user impact and reproducibility, then deduplicate using the stable case ID. Preserve the observed behavior and safe reproduction steps. Treat uncertain findings as needing review.

Validate each case against the schema before writing `cases/<id>.json` and `cases/<id>.md`. Markdown includes title, severity, category, target, viewport, reproduction steps, captured evidence, and suggested fix when available. Generate `summary.json` with a run timestamp and entries containing ID, title, severity, category, and relative case file paths. Sort entries consistently. Fail the export if validation fails and report the reason.

## Dashboard

Use React, Vite, and Tailwind in `dashboard/`. Build static assets for Vercel. Import the generated `summary.json` and case files as build inputs. Show a case list with severity filters and a detail view with reproduction steps, evidence, and the Markdown report. Display an empty state when no cases exist.

Provide a dedicated Codex Evidence Pack tab that renders `docs/CODEX_EVIDENCE_PACK.md` from a build input. Render report content as text or sanitized Markdown. Only publish reviewed, sanitized case files. A new dashboard build is required to display new cases.

## Delivery and review

Stage 4 implements the modules after design approval. Stage 5 checks schema validation, deduplication, browser checks, and dashboard views with local fixtures. Stage 6 reviews case quality and repeatability. Stage 7 deploys the dashboard. Stage 8 adds a GitHub Actions schedule and push trigger to generate fresh case artifacts and document how reviewed cases enter the next deployment.
