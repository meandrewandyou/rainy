import AutoConsent from '@duckduckgo/autoconsent';
import type { BackgroundMessage, ContentScriptMessage } from '@duckduckgo/autoconsent';
import { browser } from 'wxt/browser';
import { guardEngine, holdEngine } from './guard';
import type { EngineState, RainyRequest } from '@/shared/messages';

const ENGINE_REPLIES = ['initResp', 'evalResp'];

/** Runs autoconsent in this frame and reports how it went. */
export function startEngine() {
  let clicking = false;
  let blocked = false;

  const tell = (message: RainyRequest | ContentScriptMessage) => browser.runtime.sendMessage(message).catch(() => {});
  const report = (state: EngineState) => tell({ type: 'rainy:engine', state });

  const engine = new AutoConsent(async (message: ContentScriptMessage) => {
    switch (message.type) {
      case 'init':
      case 'eval':
        await tell(message);
        break;
      case 'popupFound':
        clicking = true;
        blocked = false;
        await report('busy');
        break;
      case 'optOutResult':
        clicking = false;
        if (!message.result && !blocked) await report('failed');
        break;
      case 'autoconsentDone':
        if (!blocked) await report(message.isCosmetic ? 'hidden' : 'rejected');
        break;
    }
  });
  guardEngine(
    engine,
    () => clicking,
    () => {
      if (blocked) return;
      // its rule was wrong about this banner, so Rainy takes it from here
      blocked = true;
      holdEngine();
      void report('failed');
    },
  );

  browser.runtime.onMessage.addListener((message: BackgroundMessage) => {
    if (ENGINE_REPLIES.includes(message.type)) void engine.receiveMessageCallback(message);
  });
}
