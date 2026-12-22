import { browser } from 'wxt/browser';
import { findBanner, isVisible, readFrame, type Banner } from './banner';
import { hide, undoHide } from './hide';
import type { EngineState, FrameFinding, RainyOrder, RainyRequest, Weather } from './messages';
import type { Settings } from './settings';
import { judge } from './text';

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
export function watchPage(settings: Settings) {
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

  const stop = watch(() => {
    if (engineBusy()) return;
    const banner = findBanner();
    if (!banner || !waitedLongEnough(banner.element)) return;
    if (verdictOn(banner) === 'banner') clear(banner.element);
  });

  /** A banner in a frame of its own: hide the floating box that holds the frame. */
  const onFinding = ({ verdict, url }: FrameFinding) => {
    const frame = [...document.querySelectorAll('iframe')].find((candidate) => candidate.src === url && isVisible(candidate));
    if (!frame || engineBusy() || !waitedLongEnough(frame)) return;
    if (verdict === 'banner') clear(floatingFrame(frame));
  };

  browser.runtime.onMessage.addListener((order: RainyOrder) => {
    switch (order.type) {
      case 'rainy:engine':
        engine = { state: order.state, since: Date.now() };
        if (order.state === 'busy') setWeather('working');
        else if (order.state === 'failed') setWeather('clear');
        else setWeather(order.state);
        break;
      case 'rainy:finding':
        onFinding(order.finding);
        break;
      case 'rainy:undo':
        stop();
        undoHide();
        weather = 'clear';
        void tell({ type: 'rainy:status', status: { weather } });
        break;
    }
  });
}

const verdictOn = (banner: Banner) => judge(banner.text, banner.buttons.map(({ kind }) => kind));

function floatingFrame(frame: HTMLElement): HTMLElement {
  let box = frame;
  for (let node = frame.parentElement; node && node !== document.body; node = node.parentElement) {
    if (getComputedStyle(node).position === 'fixed') box = node;
  }
  return box;
}

/** A frame inside the page: only reports what it sees. The top frame acts on it. */
export function watchFrame() {
  if (window.parent !== window.top) return;
  watch(() => {
    const banner = readFrame();
    if (!banner) return;
    const verdict = verdictOn(banner);
    void tell({
      type: 'rainy:finding',
      finding: { url: location.href, verdict: verdict === 'maybe-paywall' ? 'unsure' : verdict },
    });
  });
}
