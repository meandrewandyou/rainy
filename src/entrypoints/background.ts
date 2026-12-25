import { browser, type Browser } from 'wxt/browser';
import { evalSnippets, filterCompactRules } from '@duckduckgo/autoconsent';
import type { Config, ContentScriptMessage, IndexedCMPRuleset } from '@duckduckgo/autoconsent';
import compactRules from '@duckduckgo/autoconsent/rules/compact-rules.json';
import type { RainyOrder, RainyRequest, StartReply } from '@/shared/messages';
import { forgetPrivateSettings, getSettings, saveSettings, siteOf } from '@/shared/settings';
import { forgetStatus, setStatus } from '@/shared/status';
import { dropRefusal, forgetPrivateTolls, isTolled, noteRefusal, wayBackFromToll } from '@/background/toll';

const rules = compactRules as unknown as IndexedCMPRuleset;

const engineConfig: Partial<Config> = {
  enabled: true,
  autoAction: 'optOut',
  // only ever look for a "reject" button on banners there's no rule for
  heuristicMode: 'reject',
  enableHeuristicHitTest: true,
  detectMultipleCmps: true,
  // hides every Sourcepoint pop-up, pay walls included, and reports it as a rejection
  disabledCmps: ['sourcepoint-top'],
};

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: RainyRequest | ContentScriptMessage, sender, reply) => {
    const tabId = sender.tab?.id;
    if (tabId === undefined || sender.id !== browser.runtime.id) return;
    if (message.type === 'rainy:start') {
      void start(tabId, sender).then(reply);
      return true; // keeps the channel open for the reply
    }
    if (message.type === 'rainy:settings') {
      void getSettings(sender.tab?.incognito).then(reply);
      return true;
    }
    if (message.type === 'rainy:save') {
      void saveSettings(message.change, sender.tab?.incognito).then(() => reply());
      return true;
    }
    void handle(message, tabId, sender);
  });
  browser.tabs.onRemoved.addListener((tabId) => {
    void forgetStatus(tabId);
    void dropRefusal(tabId);
  });
  browser.windows.onRemoved.addListener(async () => {
    if ((await browser.windows.getAll()).some(({ incognito }) => incognito)) return;
    await Promise.all([forgetPrivateSettings(), forgetPrivateTolls()]);
  });
});

async function start(tabId: number, { frameId, url = '', tab }: Browser.runtime.MessageSender): Promise<StartReply> {
  const inPrivate = tab?.incognito ?? false;
  if (frameId !== 0) return { tolled: await isTolled(tab?.url, inPrivate) };
  await setStatus(tabId, { weather: 'clear' });
  const turnBackTo = await wayBackFromToll(tabId, url, inPrivate);
  return { tolled: await isTolled(url, inPrivate), turnBackTo };
}

async function handle(message: RainyRequest | ContentScriptMessage, tabId: number, sender: Browser.runtime.MessageSender) {
  const { frameId = 0, url = '' } = sender;
  const inPrivate = sender.tab?.incognito ?? false;
  const toFrame = (reply: unknown, target = frameId) =>
    browser.tabs.sendMessage(tabId, reply, { frameId: target }).catch(() => {}); // the page may be gone by now

  switch (message.type) {
    case 'init': {
      const { mode, offSites } = await getSettings(inPrivate);
      const mainFrame = frameId === 0;
      // frames follow the site they're shown on, not the site they come from
      const siteUrl = mainFrame ? url : sender.tab?.url;
      const site = siteOf(siteUrl);
      const enabled = mode === 'reject' && !(site && offSites.includes(site)) && !(await isTolled(siteUrl, inPrivate));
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
    case 'rainy:hands-on':
      await dropRefusal(tabId);
      break;
    case 'rainy:status':
      await setStatus(tabId, message.status);
      break;
    case 'rainy:engine':
      if (message.state === 'rejected') await noteRefusal(tabId, sender.tab?.url ?? '');
      await toFrame(message satisfies RainyOrder, 0);
      break;
    case 'rainy:finding':
      // the top frame decides what happens to the page as a whole
      await toFrame(message satisfies RainyOrder, 0);
      break;
    case 'rainy:go-back':
      // unlike history.back(), this skips pages that only redirected
      await browser.tabs.goBack(tabId).catch(() => closeTab(tabId));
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
