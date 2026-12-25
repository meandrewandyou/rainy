import { browser } from 'wxt/browser';
import { startEngine } from '@/page/engine';
import type { StartReply } from '@/shared/messages';
import { hidePicked } from '@/page/picked';
import { getSettings } from '@/page/settings';
import { siteOf } from '@/shared/settings';
import { watchFrame, watchPage } from '@/page/watcher';

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  runAt: 'document_start',
  allFrames: true,
  // some tools write their banner straight into a frame that has no address of its own
  matchOriginAsFallback: true,
  async main() {
    // the background decides whether the engine may run here, so it can start right away
    startEngine();

    const checkIn = async (): Promise<StartReply> =>
      (await browser.runtime.sendMessage({ type: 'rainy:start' }).catch(() => undefined)) ?? { tolled: false };
    const [{ tolled, turnBackTo }, settings] = await Promise.all([checkIn(), getSettings()]);

    if (window !== window.top) {
      watchFrame(settings, tolled);
      return;
    }
    if (turnBackTo) {
      location.replace(turnBackTo);
      return;
    }
    // going back can bring the page back as it was, from before we knew better
    window.addEventListener('pageshow', async (event) => {
      if (event.persisted && !tolled && (await checkIn()).tolled) location.reload();
    });
    if (settings.offSites.includes(siteOf(location.href) ?? '')) return;
    void hidePicked();
    watchPage(settings, tolled);
  },
});
