import { copyFile, mkdir, readFile, rm } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const reports = resolve(root, 'reports');
const output = resolve(root, 'dashboard/public/qa-data');
const summary = JSON.parse(await readFile(resolve(reports, 'summary.json'), 'utf8'));
// This directory is owned by the sync script. Rebuild it to remove stale cases.
await rm(output, { recursive: true, force: true });
async function copyReport(relative) {
  const source = resolve(reports, relative);
  const destination = resolve(output, relative);
  if (!source.startsWith(reports + sep) || !destination.startsWith(output + sep)) {
    throw new Error('Report path must stay within the reports directory');
  }
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
}
await copyReport('summary.json');
for (const entry of summary.cases) {
  await copyReport(entry.jsonPath);
  await copyReport(entry.markdownPath);
  const item = JSON.parse(await readFile(resolve(reports, entry.jsonPath), 'utf8'));
  if (item.screenshotPath) await copyReport(item.screenshotPath);
}
await copyFile(resolve(root, 'docs/CODEX_EVIDENCE_PACK.md'), resolve(output, 'CODEX_EVIDENCE_PACK.md'));
console.log(`Synced ${summary.cases.length} cases to dashboard/public/qa-data.`);
