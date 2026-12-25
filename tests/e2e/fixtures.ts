import { fileURLToPath } from 'node:url';
import { test as base, chromium, type BrowserContext, type Page, type Worker } from '@playwright/test';

// any Chromium build will do, such as opera-mv3
const build = process.env.RAINY_BUILD ?? 'chrome-mv3';
const extension = fileURLToPath(new URL(`../../.output/${build}`, import.meta.url));

export const SITE = 'http://localhost:4178';
export const OTHER_SITE = 'http://127.0.0.1:4178';

interface Fixtures {
  context: BrowserContext;
  worker: Worker;
  extensionId: string;
}

export const test = base.extend<Fixtures>({
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: process.env.RAINY_CHROMIUM ? undefined : 'chromium',
      // point this at another Chromium to skip `npx playwright install`
      executablePath: process.env.RAINY_CHROMIUM,
      headless: !process.env.RAINY_CHROMIUM,
      args: [
        `--disable-extensions-except=${extension}`,
        `--load-extension=${extension}`,
        ...(process.env.RAINY_CHROMIUM ? ['--headless=new'] : []),
      ],
    });
    await use(context);
    await context.close();
  },
  worker: async ({ context }, use) => {
    await use(context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker')));
  },
  extensionId: async ({ worker }, use) => {
    await use(new URL(worker.url()).host);
  },
});

export { expect } from '@playwright/test';

/** Everything a sample page saw clicked, in order. */
export const clicksOn = (page: Page) => page.evaluate(() => (window as unknown as { clicks: string[] }).clicks);

/** The status Rainy keeps for the page, as the popup would read it. */
export const weatherOf = (worker: Worker, page: Page) =>
  worker.evaluate(async (url) => {
    const { chrome } = globalThis as any;
    const tab = (await chrome.tabs.query({})).find((candidate: { url?: string }) => candidate.url === url);
    const key = `tab:${tab?.id}`;
    return (await chrome.storage.session.get(key))[key]?.weather as string | undefined;
  }, page.url());
