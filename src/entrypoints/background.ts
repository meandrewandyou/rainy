import { browser, type Browser } from 'wxt/browser';
import { evalSnippets, filterCompactRules } from '@duckduckgo/autoconsent';
import type { Config, ContentScriptMessage, IndexedCMPRuleset } from '@duckduckgo/autoconsent';
import compactRules from '@duckduckgo/autoconsent/rules/compact-rules.json';
import type { RainyOrder, RainyRequest } from '@/lib/messages';
import { getSettings, siteOf } from '@/lib/settings';
import { forgetStatus, setStatus } from '@/lib/status';

const rules = compactRules as unknown as IndexedCMPRuleset;

const engineConfig: Partial<Config> = {
  enabled: true,
  autoAction: 'optOut',
  // only ever look for a "reject" button on banners there's no rule for
  heuristicMode: 'reject',
  enableHeuristicHitTest: true,
  detectMultipleCmps: true,
};

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: RainyRequest | ContentScriptMessage, sender) => {
    const tabId = sender.tab?.id;
    if (tabId === undefined || sender.id !== browser.runtime.id) return;
    void handle(message, tabId, sender);
  });
  browser.tabs.onRemoved.addListener((tabId) => void forgetStatus(tabId));
});

async function handle(message: RainyRequest | ContentScriptMessage, tabId: number, sender: Browser.runtime.MessageSender) {
  const { frameId = 0, url = '' } = sender;
  const toFrame = (reply: unknown, target = frameId) =>
    browser.tabs.sendMessage(tabId, reply, { frameId: target }).catch(() => {}); // the page may be gone by now

  switch (message.type) {
    case 'init': {
      const { mode, offSites } = await getSettings();
      const mainFrame = frameId === 0;
      // frames follow the site they're shown on, not the site they come from
      const site = siteOf(mainFrame ? url : sender.tab?.url);
      const enabled = mode === 'reject' && !(site && offSites.includes(site));
      await toFrame({
        type: 'initResp',
        config: { ...engineConfig, enabled },
        rules: { autoconsent: [], compact: filterCompactRules(rules, { url, mainFrame }) },
      });
      break;
    }
    case 'eval': {
      const func = message.snippetId && evalSnippets[message.snippetId];
      if (!func) break;
      const result = await browser.scripting
        .executeScript({ target: { tabId, frameIds: [frameId] }, world: 'MAIN', func: func as () => unknown })
        .then(([injection]) => injection?.result)
        .catch(() => false);
      await toFrame({ type: 'evalResp', id: message.id, result });
      break;
    }
    case 'rainy:start':
      await setStatus(tabId, { weather: 'clear' });
      break;
    case 'rainy:status':
      await setStatus(tabId, message.status);
      break;
    case 'rainy:engine':
    case 'rainy:finding':
      // the top frame decides what happens to the page as a whole
      await toFrame(message satisfies RainyOrder, 0);
      break;
    case 'rainy:close-tab':
      await closeTab(tabId);
      break;
  }
}

/** Closing a window's only tab would take the window with it, so leave a fresh one behind. */
async function closeTab(tabId: number) {
  const { windowId } = await browser.tabs.get(tabId);
  const siblings = await browser.tabs.query({ windowId });
  if (siblings.length === 1) await browser.tabs.create({ windowId });
  await browser.tabs.remove(tabId);
}
