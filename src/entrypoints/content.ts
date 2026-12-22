import { browser } from 'wxt/browser';
import { startEngine } from '@/lib/engine';
import { hidePicked } from '@/lib/picked';
import { getSettings, siteOf } from '@/lib/settings';
import { watchFrame, watchPage } from '@/lib/watcher';

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  runAt: 'document_start',
  allFrames: true,
  async main() {
    // the background decides whether the engine may run here, so it can start right away
    startEngine();

    if (window !== window.top) {
      watchFrame(await getSettings());
      return;
    }
    await browser.runtime.sendMessage({ type: 'rainy:start' }).catch(() => {});
    const settings = await getSettings();
    if (settings.offSites.includes(siteOf(location.href) ?? '')) return;
    void hidePicked();
    watchPage(settings);
  },
});
