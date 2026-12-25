# Vercel Deployment Guide

## Project settings

Import this repository into Vercel and select the repository root as the Root Directory. Use the `vercel.json` settings below. The framework preset is Other.

| Setting | Value |
| --- | --- |
| Node.js | 22.12.0 or newer supported version |
| Install command | `npm ci && npm ci --prefix dashboard` |
| Build command | `npm run sync-dashboard && npm run build --prefix dashboard` |
| Output directory | `dashboard/dist` |

No runtime environment variables are required for the static dashboard. The build copies the committed report summary, cases, screenshots, and evidence pack into the published assets. To publish a new run, commit the reviewed report files and redeploy.

## Local release check

```sh
npm ci
npm ci --prefix dashboard
npm run sync-dashboard && npm run build --prefix dashboard
npm run verify-dashboard
```

The asset check verifies the built summary, referenced cases and screenshots, evidence pack, and assets referenced by the HTML entry point.

## Post-deploy checklist

- Open the deployment URL and confirm the overview shows the latest run timestamp and case count.
- Open Case Explorer, filter by severity and category, and open a case.
- Check its reproduction steps, screenshot, and Markdown copy and download controls.
- Open the Evidence Pack tab and confirm the milestone log and commit hashes appear.
- Check the browser console and network panel for failed asset requests.

## Live URL

https://codex-hackthon-umber.vercel.app/#overview

## References

- [Vercel project configuration](https://vercel.com/docs/project-configuration/vercel-json)
- [Supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
