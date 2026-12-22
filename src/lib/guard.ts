import type AutoConsent from '@duckduckgo/autoconsent';
import { findBanner, readFrame } from './banner';
import { isOffLimits, judge, statesPrice } from './text';

const CLICKABLE = 'button, a, [role="button"], input[type="button"], input[type="submit"]';

let onHold = false;
let ownClick = false;

/** Stops the engine from clicking anything more, for when Rainy has taken over a banner itself. */
export const holdEngine = () => (onHold = true);

/** A click Rainy makes on purpose, on a button it has already read. */
export function press(element: HTMLElement) {
  ownClick = true;
  element.click();
  ownClick = false;
}

/** True when a pay wall is up for sure. Poking around in its settings would only bury it. */
function atPayWall(): boolean {
  const framed = window !== window.top;
  const banner = framed ? readFrame() : findBanner();
  if (!banner) return false;
  const verdict = judge(banner.text, banner.buttons.map(({ kind }) => kind));
  return verdict === 'paywall' || (framed && verdict === 'maybe-paywall' && statesPrice(banner.text));
}

function mayClick(target: Element): boolean {
  if (onHold || atPayWall()) return false;
  const button = target.closest(CLICKABLE) ?? target;
  // checked by name, as elements inside a frame aren't instances of this window's classes
  const label =
    (button.localName === 'input' ? (button as HTMLInputElement).value : (button as HTMLElement).innerText) ||
    button.getAttribute('aria-label') ||
    '';
  return !isOffLimits(label);
}

/**
 * Holds Rainy to "never accept": whatever the engine's rules say, it can't press a button that agrees
 * to everything, starts a payment or leads to a sign-in page. Clicks made by the user are never touched.
 */
export function guardEngine(engine: AutoConsent, isClicking: () => boolean, onBlocked: () => void) {
  // the engine clicks in two ways, and can reach into frames where the page's events don't
  const { domActions } = engine;
  const clickElement = domActions.clickElement.bind(domActions);
  const click = domActions.click.bind(domActions);
  const refuse = () => {
    onBlocked();
    return false;
  };
  domActions.clickElement = async (element) => (mayClick(element) ? clickElement(element) : refuse());
  domActions.click = async (selector, all = false) => {
    const found = domActions.elementSelector(selector);
    const targets = all ? found : found.slice(0, 1);
    return targets.every(mayClick) ? click(selector, all) : refuse();
  };

  // a few rules click elements themselves, so catch those as events
  window.addEventListener(
    'click',
    (event) => {
      if (event.isTrusted || ownClick || !isClicking()) return;
      const target = event.composedPath()[0];
      if (!(target instanceof Element) || mayClick(target)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      onBlocked();
    },
    true,
  );
}
