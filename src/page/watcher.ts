import { browser } from 'wxt/browser';
import { showPayWallCard } from './overlay/card';
import { findBanner, isVisible, readFrame, type Banner } from './banner';
import { press } from './guard';
import { hide, undoHide } from './hide';
import type { EngineState, FrameFinding, RainyOrder, RainyRequest, Weather } from '@/shared/messages';
import { pick, undoPicked } from './picked';
import { probeSettings } from './probe';
import { getSettings, saveSettings } from './settings';
import { siteOf, withItem, type Settings } from '@/shared/settings';
import { isConsentText, judge, statesPrice } from './text';

/** Banners tend to turn up in the first moments of a page, though some wait for a while. */
const WATCH_FOR = 45_000;
const TICK = 400;
/** How long the engine gets to say no before we hide the banner instead. */
const HEAD_START = 2500;
const ENGINE_LIMIT = 12_000;

const tell = (message: RainyRequest) => browser.runtime.sendMessage(message).catch(() => {});

/** Runs `check` whenever the page changes, at most every TICK, for as long as banners are likely. */
function watch(check: () => void) {
  let changed = true;
  const observer = new MutationObserver(() => (changed = true));
  observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'open', 'hidden'] });
  let quietTicks = 0;
  const timer = setInterval(() => {
    // still look now and then: animations finish without touching the DOM
    if (document.hidden || (!changed && ++quietTicks % 4)) return;
    changed = false;
    check();
  }, TICK);
  const stop = () => {
    clearInterval(timer);
    observer.disconnect();
  };
  setTimeout(stop, WATCH_FOR);
  return stop;
}

/** The top frame: decides what happens to whatever banner is on screen. */
export function watchPage(settings: Settings, tolled: boolean) {
  let weather: Weather = 'clear';
  let engine: { state: EngineState | 'idle'; since: number } = { state: 'idle', since: 0 };
  let seen: { element: HTMLElement; since: number } | null = null;
  const headStart = settings.mode === 'hide' ? 0 : HEAD_START;

  const setWeather = (next: Weather) => {
    // "rejected" is the better news, so a leftover we hide afterwards doesn't replace it
    if (weather === next || (weather === 'rejected' && next === 'hidden')) return;
    weather = next;
    void tell({ type: 'rainy:status', status: { weather, canUndo: weather === 'hidden' } });
  };

  const engineBusy = () => engine.state === 'busy' && Date.now() - engine.since < ENGINE_LIMIT;

  const waitedLongEnough = (element: HTMLElement) => {
    if (seen?.element !== element) seen = { element, since: Date.now() };
    return Date.now() - Math.max(seen.since, engine.since) >= headStart;
  };

  const clear = (element: HTMLElement) => {
    hide(element);
    setWeather('hidden');
  };

  const callOut = async () => {
    if (weather === 'paywall') return;
    setWeather('paywall');
    const site = siteOf(location.href);
    if (!site || settings.stayedSites.includes(site)) return;
    if ((await showPayWallCard()) === 'leave') return leave(tolled);
    const { stayedSites } = await getSettings();
    await saveSettings({ stayedSites: withItem(stayedSites, site) });
  };

  const settle = (verdict: FrameFinding['verdict'], element: HTMLElement) => {
    if (verdict === 'banner') clear(element);
    else if (verdict === 'paywall') void callOut();
    else setWeather('unsure');
  };

  const settleOnce = makeSettler(findBanner, settings, tolled);

  const stop = watch(async () => {
    if (engineBusy() || weather === 'paywall') return;
    const banner = findBanner();
    if (!banner || !waitedLongEnough(banner.element)) return;
    const verdict = await settleOnce(banner);
    if (verdict) settle(verdict, banner.element);
  });

  /** A banner in a frame of its own: hide the floating box that holds the frame. */
  const onFinding = ({ verdict, url }: FrameFinding) => {
    const frame = [...document.querySelectorAll('iframe')].find((candidate) => isVisible(candidate) && shows(candidate, url));
    if (!frame || engineBusy() || !waitedLongEnough(frame)) return;
    settle(verdict, floatingFrame(frame));
  };

  browser.runtime.onMessage.addListener((order: RainyOrder) => {
    switch (order.type) {
      case 'rainy:engine':
        if (weather === 'paywall') break;
        engine = { state: order.state, since: Date.now() };
        if (order.state === 'busy') setWeather('working');
        else if (order.state === 'failed') setWeather('clear');
        else setWeather(order.state);
        if (order.state === 'rejected') {
          const handsOn = (event: Event) => {
            if (!event.isTrusted) return;
            window.removeEventListener('pointerdown', handsOn, true);
            void tell({ type: 'rainy:hands-on' });
          };
          window.addEventListener('pointerdown', handsOn, true);
        }
        break;
      case 'rainy:finding':
        onFinding(order.finding);
        break;
      case 'rainy:pick':
        void pick().then((done) => {
          if (!done) return;
          weather = 'hidden';
          void tell({ type: 'rainy:status', status: { weather, canUndo: true } });
        });
        break;
      case 'rainy:undo':
        stop();
        undoHide();
        void undoPicked();
        weather = 'clear';
        void tell({ type: 'rainy:status', status: { weather } });
        break;
    }
  });
}

/**
 * Turns a banner into a verdict. Presses its reject button if it has one, and opens its settings
 * screen once if that's what it takes to be sure.
 * Gives null while that's going on, or when it ended with the cookies rejected.
 */
function makeSettler(reread: () => Banner | null, { mode }: Settings, tolled: boolean) {
  let probed: FrameFinding['verdict'] | 'rejected' | 'probing' | undefined;
  let pressed = false;
  return async (banner: Banner): Promise<FrameFinding['verdict'] | null> => {
    if (tolled) return 'paywall';
    if (probed) return probed === 'probing' || probed === 'rejected' ? null : probed;
    const verdict = judge(banner.text, banner.buttons.map(({ kind }) => kind));
    const rejects = banner.buttons.filter(({ kind }) => kind === 'reject');
    if (verdict === 'banner' && mode === 'reject' && rejects.length === 1 && !pressed) {
      // the engine had its chance, but there's a plain "no" right here
      pressed = true;
      // report first: a banner in a frame takes this script down with it
      await tell({ type: 'rainy:engine', state: 'rejected' });
      press(rejects[0]!.element);
      return null;
    }
    if (verdict !== 'maybe-paywall') return verdict;
    // a frame's settings open in yet another frame, out of reach, so go by what the wall says about itself
    if (window !== window.top) return statesPrice(banner.text) ? 'paywall' : 'unsure';
    if (mode === 'hide') return 'unsure';
    probed = 'probing';
    probed = await probeSettings(banner, reread);
    if (probed === 'rejected') {
      void tell({ type: 'rainy:engine', state: 'rejected' });
      return null;
    }
    return probed;
  };
}

/** Back to wherever the user came from. A tab that started here has nowhere to go back to, so it closes. */
function leave(tolled: boolean) {
  // the payment page is behind us now, so going back one step would land on the wall again
  if (tolled) void tell({ type: 'rainy:go-back' });
  else if (history.length > 1) history.back();
  else void tell({ type: 'rainy:close-tab' });
}

/** Frames written straight into the page all share the address about:srcdoc, so tell those apart by what's in them. */
function shows(frame: HTMLIFrameElement, url: string): boolean {
  if (!url.startsWith('about:')) return frame.src === url;
  return isConsentText(frame.contentDocument?.body?.innerText ?? '');
}

function floatingFrame(frame: HTMLElement): HTMLElement {
  let box = frame;
  for (let node = frame.parentElement; node && node !== document.body; node = node.parentElement) {
    if (getComputedStyle(node).position === 'fixed') box = node;
  }
  return box;
}

/** A frame inside the page: only reports what it sees. The top frame acts on it. */
export function watchFrame(settings: Settings, tolled: boolean) {
  if (window.parent !== window.top) return;
  const settleOnce = makeSettler(readFrame, settings, tolled);
  let since = 0;
  watch(async () => {
    const banner = readFrame();
    if (!banner) return;
    since ||= Date.now();
    if (settings.mode === 'reject' && Date.now() - since < HEAD_START) return;
    const verdict = await settleOnce(banner);
    if (verdict) void tell({ type: 'rainy:finding', finding: { url: location.href, verdict } });
  });
}
