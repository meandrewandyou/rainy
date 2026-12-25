import { browser } from 'wxt/browser';
import { pickElement } from './overlay/picker';
import { hide } from './hide';
import { selectorFor } from './selector';
import { siteOf } from '@/shared/settings';
import { getSettings, saveSettings } from './settings';

const site = siteOf(location.href) ?? '';

let style: HTMLStyleElement | undefined;

async function apply() {
  const selectors = (await getSettings()).hiddenBySite[site] ?? [];
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('data-rainy', '');
  }
  // one rule each, so a selector the page can't parse doesn't take the others with it
  style.textContent = selectors.map((selector) => `${selector} { display: none !important; }`).join('\n');
  if (!style.isConnected) document.documentElement.append(style);
}

/** Keeps the things picked by hand hidden, and follows along when that list changes. */
export async function hidePicked() {
  await apply();
  browser.storage.local.onChanged.addListener((changes) => {
    if (changes.hiddenBySite) void apply();
  });
}

let picking = false;
let pickedHere: string[] = [];

/** Resolves to true once something has been picked and hidden. */
export async function pick(): Promise<boolean> {
  if (picking) return false;
  picking = true;
  const element = await pickElement();
  picking = false;
  if (!element) return false;
  const selector = selectorFor(element);
  const { hiddenBySite } = await getSettings();
  hide(element);
  pickedHere.push(selector);
  await saveSettings({ hiddenBySite: { ...hiddenBySite, [site]: [...new Set([...(hiddenBySite[site] ?? []), selector])] } });
  await apply(); // private windows don't hear about changes
  return true;
}

/** Forgets what was picked since the page loaded. Older picks are managed in settings. */
export async function undoPicked() {
  if (!pickedHere.length) return;
  const { [site]: selectors = [], ...rest } = (await getSettings()).hiddenBySite;
  const left = selectors.filter((selector) => !pickedHere.includes(selector));
  pickedHere = [];
  await saveSettings({ hiddenBySite: left.length ? { ...rest, [site]: left } : rest });
  await apply();
}
