# Codex QA dashboard

From the repository root, install dashboard dependencies with `npm ci --prefix dashboard`. Run `npm run dev --prefix dashboard` to open the local viewer.

The build runs the sync script automatically. It rebuilds `public/qa-data` from the summary, referenced case files, screenshots, and evidence pack. Run `npm run sync-dashboard` from the repository root to refresh these files manually. The generated data is tracked in Git. Build output is ignored.

For Vercel, import the repository with its root directory set to the repository root. The root `vercel.json` installs the dashboard dependencies, builds the app, and publishes `dashboard/dist`. Commit reviewed report files and redeploy to publish a new run. Only publish sanitized cases and screenshots.

The initial cases contain the affected element count in their reproduction steps. New accessibility findings also record the element type when available.
