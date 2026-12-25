import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

test('sync-dashboard copies the summary, referenced cases, and evidence pack', () => {
  const npm = process.env.npm_execpath;
  assert.ok(npm, 'Run this test through npm test');
  execFileSync(process.execPath, [npm, 'run', 'sync-dashboard'], { stdio: 'pipe' });
  const output = 'dashboard/public/qa-data';
  const summary = JSON.parse(readFileSync('reports/summary.json', 'utf8')) as { cases: { jsonPath: string; markdownPath: string }[] };
  assert.deepEqual(JSON.parse(readFileSync(join(output, 'summary.json'), 'utf8')), summary);
  for (const entry of summary.cases) {
    assert.deepEqual(JSON.parse(readFileSync(join(output, entry.jsonPath), 'utf8')), JSON.parse(readFileSync(join('reports', entry.jsonPath), 'utf8')));
    assert.equal(readFileSync(join(output, entry.markdownPath), 'utf8'), readFileSync(join('reports', entry.markdownPath), 'utf8'));
  }
  assert.ok(existsSync(join(output, 'CODEX_EVIDENCE_PACK.md')));
});
