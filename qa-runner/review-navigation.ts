import { chromium } from 'playwright';

const browser = await chromium.launch();
const headings: Record<string, string> = { doctors: 'Care team', emr: 'Medical records', pharmacy: 'Pharmacy', lab: 'Lab orders', billing: 'Billing', notifications: 'Notifications' };
try {
  for (const route of ['doctors', 'emr', 'pharmacy', 'lab', 'billing', 'notifications']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(`pageerror:${e.name}`));
    page.on('requestfailed', r => { if (r.resourceType() === 'script') errors.push('script request failed'); });
    page.on('response', r => { if (r.request().resourceType() === 'script' && r.status() >= 400) errors.push(`script HTTP ${r.status()}`); });
    try {
      await page.goto('https://hms-medico-77w5.vercel.app/#overview', { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.getByRole('heading', { name: 'Overview', exact: true }).first().waitFor({ timeout: 30000 });
      const ready = await page.getByText('Student Workspace', { exact: true }).waitFor({ timeout: 12000 }).then(() => true, () => false);
      if (!ready) { console.log(JSON.stringify({ route, ready, errors })); process.exitCode = 1; continue; }
      const toggle = page.getByRole('button', { name: 'Toggle navigation' });
      const sidebar = page.locator('.sidebar');
      const link = page.locator(`.sidebar a[href$="#${route}"]`).first();
      const before = { expanded: await toggle.getAttribute('aria-expanded'), sidebarX: (await sidebar.boundingBox())?.x };
      await toggle.click({ timeout: 10000 });
      const opened = await page.waitForFunction(() => document.querySelector('[aria-label="Toggle navigation"]')?.getAttribute('aria-expanded') === 'true', undefined, { timeout: 5000 }).then(() => true, () => false);
      const after = { expanded: await toggle.getAttribute('aria-expanded'), sidebarX: (await sidebar.boundingBox())?.x };
      let navigated = false;
      if (opened) {
        await link.click({ timeout: 10000 });
        navigated = await page.waitForURL(url => url.hash === `#${route}`, { timeout: 10000 }).then(() => true, () => false);
        if (navigated) navigated = await page.getByRole('heading', { name: headings[route], exact: true }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
      }
      console.log(JSON.stringify({ route, ready, before, after, opened, navigated, hash: new URL(page.url()).hash, errors }));
      if (!opened || !navigated) process.exitCode = 1;
    } catch (error) {
      console.log(JSON.stringify({ route, interrupted: error instanceof Error ? error.name : 'unknown', errors }));
      process.exitCode = 1;
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
