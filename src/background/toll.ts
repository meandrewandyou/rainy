import { browser } from 'wxt/browser';
import { siteOf, withItem } from '@/shared/settings';

/**
 * Some sites offer a "Continue without accepting" that leads straight to a subscription form.
 * Nothing on the banner gives that away, so it's judged by where the refusal takes you.
 */
const SOON = 6000;
const TOLL_GATE = /abonn|abbona|suscri|subscri|checkout|paywall|regist|sign-?up|sign-?in|log-?in|\babo\b/i;

const pendingKey = (tabId: number) => `refused:${tabId}`;
const TOLLED = 'tolledSites';

export const noteRefusal = (tabId: number, url: string) =>
  browser.storage.session.set({ [pendingKey(tabId)]: { url, at: Date.now() } });

/** For when the user takes over: wherever the page goes next is their own doing. */
export const dropRefusal = (tabId: number) => browser.storage.session.remove(pendingKey(tabId));

export async function isTolled(url: string | undefined): Promise<boolean> {
  const { [TOLLED]: tolled = [] } = (await browser.storage.session.get(TOLLED)) as { [TOLLED]?: string[] };
  return tolled.includes(siteOf(url) ?? '');
}

/** Called as a page starts. If a refusal just sent the tab to a toll gate, gives the address it came from. */
export async function wayBackFromToll(tabId: number, url: string): Promise<string | undefined> {
  const key = pendingKey(tabId);
  const refusal = (await browser.storage.session.get(key))[key] as { url: string; at: number } | undefined;
  if (!refusal || url === refusal.url) return;
  await dropRefusal(tabId);
  if (Date.now() - refusal.at > SOON || !TOLL_GATE.test(url) || TOLL_GATE.test(refusal.url)) return;
  const site = siteOf(refusal.url);
  if (!site) return;
  const { [TOLLED]: tolled = [] } = (await browser.storage.session.get(TOLLED)) as { [TOLLED]?: string[] };
  await browser.storage.session.set({ [TOLLED]: withItem(tolled, site) });
  return refusal.url;
}
