import { isVisible } from './banner';

type Undo = () => void;
const undos: Undo[] = [];

function setStyle(element: HTMLElement, styles: Record<string, string>) {
  for (const [property, value] of Object.entries(styles)) {
    const before = element.style.getPropertyValue(property);
    const priority = element.style.getPropertyPriority(property);
    element.style.setProperty(property, value, 'important');
    undos.push(() => element.style.setProperty(property, before, priority));
  }
}

/** Hides a banner, the shade behind it, and gives scrolling back. */
export function hide(element: HTMLElement) {
  const wasModal = element instanceof HTMLDialogElement && element.matches(':modal');
  if (wasModal) {
    // an open modal keeps the page frozen even when it can't be seen
    element.close();
    undos.push(() => element.isConnected && !element.open && element.showModal());
  }
  setStyle(element, { display: 'none' });
  findShades().forEach((shade) => setStyle(shade, { display: 'none' }));
  unlockScroll();
}

export function undoHide() {
  // newest first, so each property ends on the value it had at the start
  while (undos.length) undos.pop()!();
}

/** Empty layers stretched over the whole window, left behind once their banner is gone. */
function findShades(): HTMLElement[] {
  const shades = new Set<HTMLElement>();
  for (const [x, y] of [[0.5, 0.5], [0.05, 0.05], [0.95, 0.95]] as const) {
    const onTop = document.elementsFromPoint(innerWidth * x, innerHeight * y);
    for (const element of onTop) if (element instanceof HTMLElement && isShade(element)) shades.add(element);
  }
  return [...shades];
}

function isShade(element: HTMLElement): boolean {
  if (element === document.body || element === document.documentElement) return false;
  const { position, zIndex } = getComputedStyle(element);
  if (position !== 'fixed' && !(position === 'absolute' && Number(zIndex) > 0)) return false;
  const box = element.getBoundingClientRect();
  const coversWindow = box.width >= innerWidth * 0.95 && box.height >= innerHeight * 0.95;
  return (
    coversWindow &&
    isVisible(element) &&
    element.innerText.trim() === '' &&
    !element.querySelector('img, video, canvas, iframe, svg, input, button')
  );
}

export function unlockScroll() {
  const { body, documentElement: html } = document;
  if (!body) return;
  if (getComputedStyle(body).position === 'fixed') {
    // the usual trick is body { position: fixed; top: -<scroll position> }
    const offset = -parseFloat(getComputedStyle(body).top) || 0;
    setStyle(body, { position: 'static', top: 'auto' });
    window.scrollTo(0, offset);
  }
  const locked = [html, body].filter((element) => /hidden|clip/.test(getComputedStyle(element).overflowY));
  // an app that fits the window never scrolled in the first place
  if (Math.max(html.scrollHeight, body.scrollHeight) <= innerHeight + 40) return;
  for (const element of locked) setStyle(element, { 'overflow-y': 'auto', height: 'auto' });
}
