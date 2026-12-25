import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const dist = resolve('dashboard/dist');
const data = resolve(dist, 'qa-data');
const summary = JSON.parse(await readFile(resolve(data, 'summary.json'), 'utf8'));
await access(resolve(data, 'CODEX_EVIDENCE_PACK.md'));
for (const entry of summary.cases) {
  await access(resolve(data, entry.jsonPath));
  await access(resolve(data, entry.markdownPath));
  const item = JSON.parse(await readFile(resolve(data, entry.jsonPath), 'utf8'));
  if (item.screenshotPath) await access(resolve(data, item.screenshotPath));
}
const html = await readFile(resolve(dist, 'index.html'), 'utf8');
for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)) {
  await access(resolve(dist, '.' + match[1]));
}
console.log(`Dashboard assets verified for ${summary.cases.length} cases.`);
