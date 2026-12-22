import type { BrowserContext, Page, Worker } from '@playwright/test';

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
