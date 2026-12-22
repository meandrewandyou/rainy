import { browser } from 'wxt/browser';

export type Mode = 'reject' | 'hide';

export interface Settings {
  /** `reject`: say no first, hide as a fallback. `hide`: only ever hide. */
  mode: Mode;
  /** Sites where Rainy does nothing. */
  offSites: string[];
  /** Selectors picked by hand, per site. */
  hiddenBySite: Record<string, string[]>;
  /** Pay walls where the user chose to stay, so the card isn't shown again. */
  stayedSites: string[];
}

export const DEFAULTS: Settings = { mode: 'reject', offSites: [], hiddenBySite: {}, stayedSites: [] };

export async function getSettings(): Promise<Settings> {
  return (await browser.storage.local.get(DEFAULTS as unknown as Record<string, unknown>)) as unknown as Settings;
}

export async function saveSettings(change: Partial<Settings>) {
  await browser.storage.local.set(change);
}

/** The key a site's preferences are stored under, or null for pages Rainy can't run on. */
export function siteOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol !== 'http:' && protocol !== 'https:') return null;
    return hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export const withItem = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);
export const withoutItem = (list: string[], item: string) => list.filter((other) => other !== item);
