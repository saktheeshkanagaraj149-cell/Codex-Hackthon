import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import type { CaseFile } from '../qa-runner/types.js';
import { createCaseValidator, renderMarkdown } from './case.js';

const schema = JSON.parse(await readFile('schemas/case-file.schema.json', 'utf8'));
const run = JSON.parse(await readFile('reports/run-results.json', 'utf8')) as { timestamp: string; targetUrl: string; complete: boolean; findings: CaseFile[]; notes: string[] };
if (!run.complete) throw new Error('Cannot publish an incomplete QA run');
const validate = createCaseValidator(schema);
const cases = [...new Map(run.findings.map(f => [f.id, f])).values()].sort((a, b) => a.id.localeCompare(b.id));
for (const item of cases) {
  const id = item.id;
  if (!validate.isValid(item)) throw new Error(`Invalid case ${id}: ${validate.errors()}`);
  if (item.screenshotPath && !/^screenshots\/[a-z0-9-]+\.png$/.test(item.screenshotPath)) {
    throw new Error(`Invalid screenshot path for ${item.id}`);
  }
}
await mkdir('reports/cases', { recursive: true });
const entries = [];
for (const item of cases) {
  const jsonPath = `cases/${item.id}.json`;
  const markdownPath = `cases/${item.id}.md`;
  await writeFile(`reports/${jsonPath}`, JSON.stringify(item, null, 2) + '\n');
  await writeFile(`reports/${markdownPath}`, renderMarkdown(item));
  entries.push({ id: item.id, title: item.title, severity: item.severity, category: item.category, jsonPath, markdownPath });
}
const summary = { timestamp: run.timestamp, targetUrl: run.targetUrl, total: entries.length, cases: entries, notes: run.notes };
// Remove only obsolete files named by the previous generated summary.
let previous: { cases: { id: string; jsonPath: string; markdownPath: string }[] } | null = null;
try { previous = JSON.parse(await readFile('reports/summary.json', 'utf8')); }
catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
const currentIds = new Set(entries.map(entry => entry.id));
for (const entry of previous?.cases ?? []) {
  if (!/^QA-[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(entry.id) || currentIds.has(entry.id)) continue;
  if (entry.jsonPath === `cases/${entry.id}.json` && entry.markdownPath === `cases/${entry.id}.md`) {
    await rm(`reports/${entry.jsonPath}`, { force: true });
    await rm(`reports/${entry.markdownPath}`, { force: true });
  }
}
await writeFile('reports/summary.json', JSON.stringify(summary, null, 2) + '\n');
console.log(`Generated ${entries.length} validated cases and reports/summary.json.`);
