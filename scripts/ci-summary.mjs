import { appendFile, readFile } from 'node:fs/promises';

const destination = process.env.GITHUB_STEP_SUMMARY;
if (!destination) throw new Error('GITHUB_STEP_SUMMARY is required');
if (process.env.QA_OUTCOME !== 'success') {
  await appendFile(destination, '## Functional QA\n\nThe QA sweep did not complete successfully. See the job logs.\n');
} else {
  const summary = JSON.parse(await readFile('reports/summary.json', 'utf8'));
  const categories = [['a11y', 'Accessibility'], ['console', 'Console'], ['network', 'Network'], ['ui', 'UI'], ['responsive', 'Responsive']];
  const rows = categories.map(([key, label]) => `| ${label} | ${summary.cases.filter(c => c.category === key).length} |`);
  const text = ['## Functional QA', '', `Run timestamp: ${summary.timestamp}`, '', `Total validated cases: **${summary.total}**`, '', '| Category | Cases |', '| --- | ---: |', ...rows, ''].join('\n');
  await appendFile(destination, text);
}
