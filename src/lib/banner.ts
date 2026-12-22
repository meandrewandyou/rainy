import { classifyButton, isConsentText, type ButtonKind } from './text';

export interface BannerButton {
  element: HTMLElement;
  kind: ButtonKind;
}

export interface Banner {
  element: HTMLElement;
  text: string;
  buttons: BannerButton[];
}

const HINTS = ['cookie', 'consent', 'gdpr', 'cmp', 'privacy']
  .flatMap((word) => [`[id*="${word}" i]`, `[class*="${word}" i]`])
  .concat('[role="dialog"]', '[role="alertdialog"]', '[aria-modal="true"]', 'dialog[open]')
  .join(',');
const BUTTONS = 'button, a, [role="button"], input[type="button"], input[type="submit"]';
/** More text than this and we're looking at the page itself, or a policy. */
const MAX_TEXT = 6000;

export function isVisible(element: Element): boolean {
  const box = element.getBoundingClientRect();
  return box.width > 1 && box.height > 1 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
}

/** querySelectorAll that also looks inside open shadow roots, where some consent tools live. */
export function queryDeep(root: ParentNode, selector: string): HTMLElement[] {
  const found = [...root.querySelectorAll<HTMLElement>(selector)];
  for (const host of shadowHosts(root)) found.push(...queryDeep(host.shadowRoot!, selector));
  return found;
}

function shadowHosts(root: ParentNode): Element[] {
  // the root's own shadow counts too: the banner is often the host element
  const own = root instanceof Element && root.shadowRoot ? [root] : [];
  const inside = [...root.querySelectorAll('*')].filter((element) => element.shadowRoot);
  return [...own, ...inside];
}

function textOf(element: HTMLElement): string {
  const inner = shadowHosts(element).map((host) =>
    [...host.shadowRoot!.children].map((child) => (child as HTMLElement).innerText ?? '').join('\n'),
  );
  return [element.innerText, ...inner].join('\n').trim();
}

const parentOf = (element: Element): Element | null =>
  element.parentElement ?? (element.getRootNode() instanceof ShadowRoot ? (element.getRootNode() as ShadowRoot).host : null);

/** The outermost floating box around an element: the banner as a whole, not just its text. */
function floatingBox(start: Element): HTMLElement | null {
  let box: HTMLElement | null = null;
  for (let node: Element | null = start; node; node = parentOf(node)) {
    if (node === document.body || node === document.documentElement) break;
    const { position } = getComputedStyle(node);
    const floats = position === 'fixed' || position === 'sticky' || (node instanceof HTMLDialogElement && node.open);
    if (floats && (node as HTMLElement).innerText.length < MAX_TEXT) box = node as HTMLElement;
  }
  return box;
}

/** What's on top at a grid of points fine enough that no readable banner slips between them. */
function elementsOnTop(): Element[] {
  const found = new Set<Element>();
  const step = Math.max(60, innerHeight / 14);
  for (let y = 20; y < innerHeight; y += step) {
    for (const x of [0.08, 0.5, 0.92]) {
      const element = elementAt(innerWidth * x, y);
      if (element) found.add(element);
    }
  }
  return [...found];
}

/** elementFromPoint stops at a shadow host, so keep going to what's really there. */
function elementAt(x: number, y: number): Element | null {
  let element = document.elementFromPoint(x, y);
  while (element?.shadowRoot) {
    const inner: Element | null = element.shadowRoot.elementFromPoint(x, y);
    if (!inner || inner === element) break;
    element = inner;
  }
  return element;
}

export function read(element: HTMLElement): Banner {
  const buttons = queryDeep(element, BUTTONS)
    .filter(isVisible)
    .map((button) => ({
      element: button,
      kind: classifyButton(
        (button instanceof HTMLInputElement ? button.value : button.innerText) || button.getAttribute('aria-label') || '',
      ),
    }));
  return { element, text: textOf(element), buttons };
}

/** Finds a cookie banner that's on screen, or null. Sign-in boxes, age gates and newsletters don't count. */
export function findBanner(): Banner | null {
  const boxes = new Set<HTMLElement>();
  for (const candidate of [...queryDeep(document, HINTS), ...elementsOnTop()]) {
    const box = floatingBox(candidate);
    if (box) boxes.add(box);
  }
  for (const box of boxes) {
    if (box.hasAttribute('data-rainy') || !isVisible(box) || holdsWork(box)) continue;
    const banner = read(box);
    const answerable = banner.buttons.some(({ kind }) => kind !== 'other');
    if (answerable && banner.text.length < MAX_TEXT && isConsentText(banner.text)) return banner;
  }
  return null;
}

/** For a consent tool's own frame, where the whole document is the banner. */
export function readFrame(): Banner | null {
  if (!document.body || innerWidth < 200 || innerHeight < 60) return null;
  const banner = read(document.body);
  if (banner.text.length > MAX_TEXT || !banner.buttons.some(({ kind }) => kind !== 'other')) return null;
  return isConsentText(banner.text) ? banner : null;
}

/** Boxes people type into, or that hold the page's own content, are never treated as banners. */
function holdsWork(box: HTMLElement): boolean {
  return Boolean(box.querySelector('input[type="password"], input[type="email"], input[type="search"], textarea, main, article, video'));
}
