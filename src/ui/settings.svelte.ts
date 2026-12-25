import { browser } from 'wxt/browser';
import { DEFAULTS, getSettings, saveSettings, type Settings } from '@/shared/settings';

/** Settings that stay in step with storage, whichever Rainy page changes them. */
export function liveSettings(inPrivate: Promise<boolean> | boolean = false) {
  let current = $state<Settings>({ ...DEFAULTS });
  let ready = $state(false);
  const load = async () => {
    current = await getSettings(await inPrivate);
    ready = true;
  };
  void load();
  browser.storage.local.onChanged.addListener(() => void load());
  browser.storage.session.onChanged.addListener(() => void load());
  return {
    get value() {
      return current;
    },
    get ready() {
      return ready;
    },
    save: async (change: Partial<Settings>) => saveSettings($state.snapshot(change) as Partial<Settings>, await inPrivate),
  };
}
