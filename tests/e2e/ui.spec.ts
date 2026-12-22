import type { BrowserContext, Page, Worker } from '@playwright/test';
import { expect, SITE, test } from './fixtures';

/** Opens the popup as a page of its own, pointed at another tab. */
export async function openPopup(context: BrowserContext, worker: Worker, extensionId: string, page: Page) {
  const tabId = await worker.evaluate(async (url) => {
    const tabs = await (globalThis as any).chrome.tabs.query({});
    return tabs.find((tab: { url?: string }) => tab.url === url).id as number;
  }, page.url());
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html?tab=${tabId}`);
  return popup;
}

test('popup turns Rainy off for a site, and settings turn it back on', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/unknown-reject.html`);
  const popup = await openPopup(context, worker, extensionId, page);
  await expect(popup.getByRole('heading', { name: 'Cookies rejected' })).toBeVisible();

  await popup.getByRole('switch').uncheck();
  await expect(popup.getByRole('heading', { name: 'Off on this site' })).toBeVisible();
  await popup.getByRole('button', { name: 'Reload page to apply' }).click();
  await page.waitForTimeout(4000);
  await expect(page.locator('#zz1')).toBeVisible();

  const settings = await context.newPage();
  await settings.goto(`chrome-extension://${extensionId}/options.html`);
  await settings.getByRole('button', { name: 'Turn on: localhost' }).click();
  await page.reload();
  await expect(page.locator('#zz1')).toBeHidden();
});

test('popup brings a hidden banner back', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/accept-only.html`);
  await expect(page.locator('#zz1')).toBeHidden();
  const popup = await openPopup(context, worker, extensionId, page);
  await popup.getByRole('button', { name: 'Show the banner again' }).click();
  await expect(page.locator('#zz1')).toBeVisible();
  await page.waitForTimeout(3500);
  await expect(page.locator('#zz1')).toBeVisible();
});

test('"Only hide" never clicks', async ({ context, extensionId }) => {
  const settings = await context.newPage();
  await settings.goto(`chrome-extension://${extensionId}/options.html`);
  await settings.getByRole('radio', { name: /Only hide/ }).check();
  const page = await context.newPage();
  await page.goto(`${SITE}/onetrust.html`);
  await expect(page.locator('#onetrust-banner-sdk')).toBeHidden();
  expect(await page.evaluate(() => (window as any).clicks)).toEqual([]);
});
