import { isPay, isPlainAccept } from './text';

const CLICKABLE = 'button, a, [role="button"], input[type="button"], input[type="submit"]';

const labelOf = (element: Element) =>
  element instanceof HTMLInputElement
    ? element.value
    : (element as HTMLElement).innerText || element.getAttribute('aria-label') || '';

/**
 * Holds Rainy to "never accept". While the engine is clicking through a banner, any scripted click
 * that would agree to everything or start a payment is stopped before the page sees it.
 * Clicks made by the user are never touched.
 */
export function guardClicks(isEngineActive: () => boolean, onBlocked: () => void) {
  window.addEventListener(
    'click',
    (event) => {
      if (event.isTrusted || !isEngineActive()) return;
      const path = event.composedPath().filter((node): node is Element => node instanceof Element);
      const target = path.find((node) => node.matches(CLICKABLE)) ?? path[0];
      if (!target) return;
      const label = labelOf(target);
      if (!isPay(label) && !isPlainAccept(label)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      onBlocked();
    },
    true,
  );
}
