import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import type { CaseFile } from '../qa-runner/types.js';

export function createCaseValidator(schema: object) {
  const ajv = new Ajv2020({ allErrors: true });
  addFormats.default(ajv);
  const validate = ajv.compile(schema);
  return {
    isValid: (value: unknown): boolean => Boolean(validate(value)),
    errors: () => ajv.errorsText(validate.errors),
  };
}

export function renderMarkdown(item: CaseFile): string {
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
  if (!item.consoleErrors.length && !item.networkFailures.length && !item.screenshotPath && !item.affectedElement) lines.push('No additional evidence captured.');
  lines.push('', '## Review', '', 'Confirm the behavior and its impact before filing a bug.', '');
  return lines.join('\n');
}
