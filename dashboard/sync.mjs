import { copyFile, mkdir, mkdtemp, readFile, rename, rm } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const reports = resolve(root, 'reports');
const parent = resolve(root, 'dashboard/public');
const output = resolve(parent, 'qa-data');
const summary = JSON.parse(await readFile(resolve(reports, 'summary.json'), 'utf8'));
await mkdir(parent, { recursive: true });
const staging = await mkdtemp(resolve(parent, '.qa-data-'));
const backup = staging + '.previous';
let movedPrevious = false;
let installed = false;

async function copyReport(relative) {
  const source = resolve(reports, relative);
  const destination = resolve(staging, relative);
  if (!source.startsWith(reports + sep) || !destination.startsWith(staging + sep)) {
    throw new Error('Report path must stay within the reports directory');
  }
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
}

try {
  await copyReport('summary.json');
  for (const entry of summary.cases) {
    await copyReport(entry.jsonPath);
    await copyReport(entry.markdownPath);
    const item = JSON.parse(await readFile(resolve(reports, entry.jsonPath), 'utf8'));
    if (item.screenshotPath) await copyReport(item.screenshotPath);
  }
  await copyFile(resolve(root, 'docs/CODEX_EVIDENCE_PACK.md'), resolve(staging, 'CODEX_EVIDENCE_PACK.md'));
  try { await rename(output, backup); movedPrevious = true; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  try { await rename(staging, output); installed = true; }
  catch (error) {
    if (movedPrevious) {
      try { await rename(backup, output); }
      catch (restoreError) { throw new AggregateError([error, restoreError], `Restore previous data from ${backup}`); }
    }
    throw error;
  }
} finally {
  await rm(staging, { recursive: true, force: true });
  if (installed && movedPrevious) await rm(backup, { recursive: true, force: true });
}
console.log(`Synced ${summary.cases.length} cases to dashboard/public/qa-data.`);
