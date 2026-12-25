import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import type { CaseFile, Viewport } from './types.js';
import { navigateFromOverview } from './navigation.js';

const base = new URL(process.env.QA_TARGET_URL || 'https://hms-medico-77w5.vercel.app/#overview');
if (!['http:', 'https:'].includes(base.protocol)) throw new Error('QA_TARGET_URL must use HTTP or HTTPS');
const routes = [
  ['overview', 'Overview'], ['patients', 'Patients'], ['doctors', 'Care team'],
  ['appointments', 'Appointments'], ['emr', 'Medical records'], ['lab', 'Lab orders'],
  ['pharmacy', 'Pharmacy'], ['billing', 'Billing'], ['notifications', 'Notifications'],
];
const viewports = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
const knownWorkspaceRoutes = [...routes.map(([name]) => name), 'services', 'tests', 'dispenses'];
const findings: CaseFile[] = [];
const runNotes: string[] = [];
let interruptedChecks = 0;
const stamp = new Date().toISOString();
const target = new URL(base.href);
target.username = '';
target.password = '';
target.search = '';
target.hash = 'overview';
await mkdir('reports/screenshots', { recursive: true });

// Persist only coarse diagnostics. Browser messages and URLs can contain patient data.
function safeMessage(message: string) {
  const text = String(message);
  const kind = text.match(/\b(TypeError|ReferenceError|SyntaxError|RangeError|Error)\b/)?.[1];
  if (kind) return `${kind} (details omitted)`;
  if (/failed to load resource/i.test(text)) return 'Resource failed to load';
  return 'Browser console message (details omitted)';
}
function safeUrl(value: string) {
  try { return `${new URL(value).origin}/`; } catch { return `${base.origin}/`; }
}
function idFor(route: string, viewport: Viewport, category: CaseFile['category'], key: string) {
  return 'QA-' + createHash('sha256').update(JSON.stringify([base.origin, route, viewport, category, key])).digest('hex').slice(0, 16).toUpperCase();
}
const maskStyle = `* { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; background-image: none !important; border-color: #888 !important; } img, svg, canvas, video, iframe, input, textarea, select, [contenteditable] { visibility: hidden !important; } *::before, *::after { content: none !important; }`;
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport });
    for (const [route, heading] of routes) {
      const page = await context.newPage();
      const consoleErrors: CaseFile['consoleErrors'] = [];
      const networkFailures: CaseFile['networkFailures'] = [];
      const pending: CaseFile[] = [];
      const seen = new Set<string>();
      const url = new URL(base.href);
      url.hash = route;
      function add(category: CaseFile['category'], key: string, title: string, severity: CaseFile['severity'], steps: string[], extra: Partial<CaseFile> = {}) {
        const id = idFor(route, viewport, category, key);
        if (seen.has(id)) return;
        seen.add(id);
        pending.push({ id, title, severity, category, targetUrl: url.href, viewport,
          reproSteps: [`Open the ${route} workspace page at the recorded viewport.`, ...steps],
          consoleErrors: [], networkFailures: [], screenshotPath: null, timestamp: stamp, ...extra });
      }
      page.on('console', msg => {
        if (msg.type() === 'error') consoleErrors.push({ level: 'error', message: safeMessage(msg.text()) });
      });
      page.on('pageerror', error => consoleErrors.push({ level: 'error', message: safeMessage(error.name) }));
      page.on('requestfailed', request => networkFailures.push({ url: safeUrl(request.url()), method: request.method(), status: null, error: 'Request failed or was aborted' }));
      page.on('response', response => {
        if (response.status() >= 400) networkFailures.push({ url: safeUrl(response.url()), method: response.request().method(), status: response.status(), error: null });
      });
      try {
        let navigationClicked = false;
        const start = new URL(base.href);
        start.hash = 'overview';
        const response = await page.goto(start.href, { waitUntil: 'commit', timeout: 30000 });
        if (response && response.status() >= 400) throw new Error(`Initial page returned HTTP ${response.status()}`);
        // The Medico heading is visible before its workspace controls are ready.
        if (base.hostname === 'hms-medico-77w5.vercel.app') {
          await page.getByText('Student Workspace', { exact: true }).waitFor({ state: 'visible', timeout: 30000 });
        } else if (process.env.QA_READY_SELECTOR) {
          await page.locator(process.env.QA_READY_SELECTOR).waitFor({ state: 'visible', timeout: 30000 });
        } else {
          await page.waitForLoadState('domcontentloaded', { timeout: 30000 });
        }
        if (route !== 'overview') {
          await page.getByRole('heading', { name: 'Overview', exact: true }).first().waitFor({ timeout: 20000 });
          const mobile = viewport.width < 680;
          const navigation = await navigateFromOverview(page, route, mobile);
          if (navigation === 'clicked') {
            navigationClicked = true;
          } else {
            const title = navigation === 'menu-missing' ? 'Mobile navigation toggle not found' : navigation === 'menu-did-not-open' ? 'Mobile navigation drawer did not open' : navigation === 'link-missing' ? 'Workspace navigation link not available' : 'Workspace link did not navigate';
            add(mobile ? 'responsive' : 'ui', `navigation-${navigation}`, title, 'medium', ['Open the workspace navigation and select the destination.']);
            await page.goto(url.href, { waitUntil: 'commit', timeout: 30000 });
            runNotes.push(`${route} at ${viewport.width}: ${navigation}; checked direct route after navigation failure`);
          }
        }
        const headingReady = await page.getByRole('heading', { name: heading, exact: true }).first()
          .waitFor({ timeout: 8000 }).then(() => true, () => false);
        if (!headingReady) {
          add('ui', 'missing-heading', `Expected ${heading} heading did not appear`, 'medium', ['Check whether the page heading appears within eight seconds.']);
          throw new Error('Destination heading did not appear');
        }
        if (navigationClicked) runNotes.push(`${route} at ${viewport.width}: navigation click passed`);
        await page.waitForTimeout(1500);
        const brokenLink = await page.locator('a:visible').evaluateAll((anchors, knownRoutes) => anchors.some(a => {
          const href = a.getAttribute('href');
          if (!href || href === '#') return true;
          const dest = new URL(href, location.href);
          if (dest.origin !== location.origin || dest.pathname !== location.pathname || !dest.hash) return false;
          const fragment = dest.hash.slice(1).split('?')[0];
          return !knownRoutes.includes(fragment) && !document.getElementById(fragment);
        }), knownWorkspaceRoutes);
        if (brokenLink) {
          add('ui', 'broken-link', 'Visible link has no recognized destination', 'medium', ['Inspect visible links for empty or unrecognized page destinations.']);
        }
        const overflow = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
        if (overflow.scroll > overflow.width + 1) {
          add('responsive', 'horizontal-overflow', 'Page exceeds viewport width', 'medium', ['Check for horizontal page scrolling.']);
        }
        const axe = await new AxeBuilder({ page }).analyze();
        for (const violation of axe.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')) {
          const tag = violation.nodes[0]?.html.match(/^<([a-z][a-z0-9-]*)/i)?.[1] || 'element';
          add('a11y', violation.id, `Accessibility: ${violation.id}`, violation.impact === 'critical' ? 'high' : 'medium',
            [`Run an accessibility scan and inspect the ${violation.id} finding (${violation.nodes.length} affected elements).`],
            { affectedElement: `${tag} (${violation.nodes.length} affected elements)` });
        }
      } catch (error) {
        interruptedChecks++;
        runNotes.push(`${route} ${viewport.width}x${viewport.height}: check interrupted (${error instanceof Error ? error.name : 'unknown'})`);
      }
      if (consoleErrors.length) add('console', 'browser-errors', 'Browser console or page errors', 'medium', ['Open browser developer tools and inspect the console.'], { consoleErrors: consoleErrors.slice(0, 20) });
      if (networkFailures.length) add('network', 'request-failures', 'Requests failed during page load', 'medium', ['Inspect the Network panel during page load.'], { networkFailures: networkFailures.slice(0, 20) });
      if (pending.length) {
        const screenshotPath = `screenshots/${route}-${viewport.width}.png`;
        try {
          await page.screenshot({ path: `reports/${screenshotPath}`, style: maskStyle, timeout: 5000, animations: 'disabled' });
          for (const finding of pending) finding.screenshotPath = screenshotPath;
        } catch { runNotes.push(`${route}: sanitized screenshot unavailable`); }
        findings.push(...pending);
      }
      await page.close();
    }
    await context.close();
  }
} finally { await browser.close(); }
await writeFile('reports/run-results.json', JSON.stringify({ timestamp: stamp, targetUrl: target.href, complete: interruptedChecks === 0, interruptedChecks, findings, notes: runNotes }, null, 2));
console.log(`Collected ${findings.length} findings. ${runNotes.length} run notes.`);
if (interruptedChecks) {
  console.error(`${interruptedChecks} checks interrupted. The run is incomplete.`);
  process.exitCode = 1;
}
