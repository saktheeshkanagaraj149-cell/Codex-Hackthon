import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import type { CaseFile } from '../qa-runner/types.js';

const schema = JSON.parse(await readFile('schemas/case-file.schema.json', 'utf8'));
const run = JSON.parse(await readFile('reports/run-results.json', 'utf8')) as { timestamp: string; findings: CaseFile[]; notes: string[] };
const ajv = new Ajv2020({ allErrors: true });
addFormats.default(ajv);
const validate = ajv.compile(schema);
const cases = [...new Map(run.findings.map(f => [f.id, f])).values()].sort((a, b) => a.id.localeCompare(b.id));
for (const item of cases) {
  const id = item.id;
  if (!validate(item)) throw new Error(`Invalid case ${id}: ${ajv.errorsText(validate.errors)}`);
  if (item.screenshotPath && !/^screenshots\/[a-z0-9-]+\.png$/.test(item.screenshotPath)) {
    throw new Error(`Invalid screenshot path for ${item.id}`);
  }
}
await mkdir('reports/cases', { recursive: true });
const entries = [];
for (const item of cases) {
  const lines = [
    `# ${item.title}`, '', `- **ID:** ${item.id}`, `- **Severity:** ${item.severity}`,
    `- **Category:** ${item.category}`, `- **Target:** ${item.targetUrl}`,
    `- **Viewport:** ${item.viewport.width} × ${item.viewport.height}`, `- **Observed:** ${item.timestamp}`,
    '', '## Reproduction steps', '', ...item.reproSteps.map((step, i) => `${i + 1}. ${step}`),
    '', '## Evidence', '',
  ];
  if (item.affectedElement) lines.push(`- Affected element: ${item.affectedElement}`);
  for (const entry of item.consoleErrors) lines.push(`- Console ${entry.level}: ${entry.message}`);
  for (const entry of item.networkFailures) lines.push(`- ${entry.method} ${entry.url} — ${entry.status ?? entry.error}`);
  if (item.screenshotPath) lines.push(`- Layout screenshot: [${item.screenshotPath}](../${item.screenshotPath})`);
  if (!item.consoleErrors.length && !item.networkFailures.length && !item.screenshotPath) lines.push('No additional evidence captured.');
  lines.push('', '## Review', '', 'Confirm the behavior and its impact before filing a bug.', '');
  const jsonPath = `cases/${item.id}.json`;
  const markdownPath = `cases/${item.id}.md`;
  await writeFile(`reports/${jsonPath}`, JSON.stringify(item, null, 2) + '\n');
  await writeFile(`reports/${markdownPath}`, lines.join('\n'));
  entries.push({ id: item.id, title: item.title, severity: item.severity, category: item.category, jsonPath, markdownPath });
}
const summary = { timestamp: run.timestamp, total: entries.length, cases: entries, notes: run.notes };
await writeFile('reports/summary.json', JSON.stringify(summary, null, 2) + '\n');
console.log(`Generated ${entries.length} validated cases and reports/summary.json.`);
