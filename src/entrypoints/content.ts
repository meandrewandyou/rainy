import { browser } from 'wxt/browser';
import { startEngine } from '@/lib/engine';
import type { EngineState, RainyOrder, RainyRequest, Weather } from '@/lib/messages';

const WEATHER: Record<EngineState, Weather> = {
  busy: 'working',
  rejected: 'rejected',
  hidden: 'hidden',
  failed: 'clear',
};

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  runAt: 'document_start',
  allFrames: true,
  main() {
    const tell = (message: RainyRequest) => browser.runtime.sendMessage(message).catch(() => {});
    if (window === window.top) {
      void tell({ type: 'rainy:start' });
      browser.runtime.onMessage.addListener((order: RainyOrder) => {
        if (order.type === 'rainy:engine') void tell({ type: 'rainy:status', status: { weather: WEATHER[order.state] } });
      });
    }
    startEngine();
  },
});
