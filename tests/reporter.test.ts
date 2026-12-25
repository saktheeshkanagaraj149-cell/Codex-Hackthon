import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCaseValidator, renderMarkdown } from '../reporter/case.js';
import type { CaseFile } from '../qa-runner/types.js';

const schema = JSON.parse(readFileSync('schemas/case-file.schema.json', 'utf8'));
const validator = createCaseValidator(schema);
const example: CaseFile = {
  id: 'QA-ABC123', title: 'Example contrast issue', severity: 'medium', category: 'a11y',
  targetUrl: 'https://example.com/#overview', viewport: { width: 390, height: 844 },
  reproSteps: ['Open the overview.', 'Inspect the heading.'], consoleErrors: [], networkFailures: [],
  screenshotPath: 'screenshots/overview-390.png', timestamp: '2026-01-01T12:00:00Z',
};

test('accepts a complete case and a case without a screenshot', () => {
  assert.equal(validator.isValid(example), true, validator.errors());
  assert.equal(validator.isValid({ ...example, screenshotPath: null }), true, validator.errors());
});
test('rejects missing fields, invalid severity, and invalid viewport', () => {
  const { title: _title, ...missingTitle } = example;
  for (const invalid of [missingTitle, { ...example, severity: 'urgent' }, { ...example, viewport: { width: 0, height: 844 } }]) {
    assert.equal(validator.isValid(invalid), false);
  }
});
test('rejects malformed timestamps and network failures', () => {
  assert.equal(validator.isValid({ ...example, timestamp: 'yesterday' }), false);
  assert.equal(validator.isValid({ ...example, networkFailures: [{ url: 'https://example.com/', method: 'GET', status: 200, error: null }] }), false);
});
test('renders severity, ordered steps, and a relative screenshot link', () => {
  const markdown = renderMarkdown(example);
  assert.match(markdown, /\*\*Severity:\*\* medium/);
  assert.match(markdown, /1\. Open the overview\.\n2\. Inspect the heading\./);
  assert.match(markdown, /\[screenshots\/overview-390\.png\]\(\.\.\/screenshots\/overview-390\.png\)/);
});
test('renders a clean evidence section when no screenshot exists', () => {
  const markdown = renderMarkdown({ ...example, screenshotPath: null });
  assert.match(markdown, /No additional evidence captured\./);
  assert.doesNotMatch(markdown, /undefined|null/);
});
