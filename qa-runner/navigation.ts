import type { Page } from 'playwright';

export type NavigationResult = 'clicked' | 'menu-missing' | 'menu-did-not-open' | 'link-missing' | 'did-not-navigate';

/** Navigate from the overview using the workspace controls. */
export async function navigateFromOverview(page: Page, route: string, mobile: boolean): Promise<NavigationResult> {
  const link = page.locator(`.sidebar a[href$="#${route}"]:visible`).first();
  if (mobile) {
    const toggle = page.getByRole('button', { name: 'Toggle navigation' });
    if (await toggle.isVisible()) {
      try {
        await toggle.click({ timeout: 10000 });
        await page.waitForFunction(name => {
          const anchor = [...document.querySelectorAll('.sidebar a')].find(a => a.getAttribute('href')?.endsWith(`#${name}`));
          if (!anchor) return false;
          const box = anchor.getBoundingClientRect();
          return box.width > 0 && box.height > 0 && box.left >= 0 && box.right <= innerWidth;
        }, route, { timeout: 5000 });
      } catch { return 'menu-did-not-open'; }
    } else {
      const box = await link.count() ? await link.boundingBox() : null;
      const width = page.viewportSize()?.width ?? 0;
      if (!box || box.x < 0 || box.x + box.width > width) return 'menu-missing';
    }
  }
  if (!await link.count()) return 'link-missing';
  try {
    await link.click({ timeout: 10000 });
    await page.waitForURL(url => url.hash.split('?')[0] === `#${route}`, { timeout: 10000 });
    return 'clicked';
  } catch { return 'did-not-navigate'; }
}
