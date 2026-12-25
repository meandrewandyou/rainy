import { browser } from 'wxt/browser';
import type { PageStatus } from './messages';

const keyFor = (tabId: number) => `tab:${tabId}`;

export async function setStatus(tabId: number, status: PageStatus) {
  await browser.storage.session.set({ [keyFor(tabId)]: status });
  const walled = status.weather === 'paywall';
  // the tab can close at any point; a missing badge is nothing to worry about
  await Promise.allSettled([
    browser.action.setBadgeBackgroundColor({ tabId, color: '#c2410c' }),
    browser.action.setBadgeText({ tabId, text: walled ? '€' : '' }),
  ]);
}

export async function getStatus(tabId: number): Promise<PageStatus | undefined> {
  return (await browser.storage.session.get(keyFor(tabId)))[keyFor(tabId)] as PageStatus | undefined;
}

export const forgetStatus = (tabId: number) => browser.storage.session.remove(keyFor(tabId));

export function onStatusChange(tabId: number, listener: (status: PageStatus | undefined) => void) {
  browser.storage.session.onChanged.addListener((changes) => {
    const change = changes[keyFor(tabId)];
    if (change) listener(change.newValue as PageStatus | undefined);
  });
}
