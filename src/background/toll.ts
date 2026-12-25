import { browser } from 'wxt/browser';
import { siteOf, withItem } from '@/shared/settings';

/**
 * Some sites offer a "Continue without accepting" that leads straight to a subscription form.
 * Nothing on the banner gives that away, so it's judged by where the refusal takes you.
 */
const SOON = 6000;
const TOLL_GATE = /abonn|abbona|suscri|subscri|checkout|paywall|regist|sign-?up|sign-?in|log-?in|\babo\b/i;

const pendingKey = (tabId: number) => `refused:${tabId}`;
/** Private windows get a list of their own. */
const tolledKey = (inPrivate: boolean) => (inPrivate ? 'privateTolledSites' : 'tolledSites');

async function tolledSites(inPrivate: boolean): Promise<string[]> {
  const key = tolledKey(inPrivate);
  return ((await browser.storage.session.get(key))[key] ?? []) as string[];
}

export const forgetPrivateTolls = () => browser.storage.session.remove(tolledKey(true));

export const noteRefusal = (tabId: number, url: string) =>
  browser.storage.session.set({ [pendingKey(tabId)]: { url, at: Date.now() } });

/** For when the user takes over: wherever the page goes next is their own doing. */
export const dropRefusal = (tabId: number) => browser.storage.session.remove(pendingKey(tabId));

export async function isTolled(url: string | undefined, inPrivate: boolean): Promise<boolean> {
  return (await tolledSites(inPrivate)).includes(siteOf(url) ?? '');
}

/** Called as a page starts. If a refusal just sent the tab to a toll gate, gives the address it came from. */
export async function wayBackFromToll(tabId: number, url: string, inPrivate: boolean): Promise<string | undefined> {
  const key = pendingKey(tabId);
  const refusal = (await browser.storage.session.get(key))[key] as { url: string; at: number } | undefined;
  if (!refusal || url === refusal.url) return;
  await dropRefusal(tabId);
  if (Date.now() - refusal.at > SOON || !TOLL_GATE.test(url) || TOLL_GATE.test(refusal.url)) return;
  const site = siteOf(refusal.url);
  if (!site) return;
  await browser.storage.session.set({ [tolledKey(inPrivate)]: withItem(await tolledSites(inPrivate), site) });
  return refusal.url;
}
