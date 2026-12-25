import { make, showOverlay } from './overlay';

const CSS = `
.shield { position: fixed; inset: 0; width: auto; height: auto; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: none; cursor: crosshair; overflow: hidden; }
.outline { position: absolute; border-radius: 10px; background: rgb(99 176 236 / .3); box-shadow: 0 0 0 2px #0a5fb4, 0 0 0 4px rgb(255 255 255 / .85); pointer-events: none; }
.bar { left: 50%; bottom: 24px; translate: -50% 0; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; max-width: calc(100vw - 32px); padding: 10px 10px 10px 20px; border-radius: 30px; cursor: default; }
.bar.up { top: 24px; bottom: auto; }
.bar span { margin-right: 8px; }`;

function isPinned(element: Element | null) {
  for (let at = element; at; at = at.parentElement) {
    if (/fixed|sticky/.test(getComputedStyle(at).position)) return true;
  }
  return false;
}

/** Lets the user point at something on the page. Resolves with it, or null if they change their mind. */
export function pickElement(): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    let target: HTMLElement | null = null;
    let chosen = false;

    const hint = make('span', { ariaLive: 'polite' }, 'Click what you want gone.');
    const confirm = make('button', { className: 'main', hidden: true, onclick: () => finish(target) }, 'Hide it');
    const wider = make('button', { hidden: true, onclick: () => aim(target?.parentElement ?? null) }, 'Select more');
    const cancel = make('button', { onclick: () => finish(null) }, 'Cancel');
    const bar = make('div', { className: 'glass bar', role: 'dialog', ariaLabel: 'Rainy' }, hint, confirm, wider, cancel);
    const outline = make('div', { className: 'outline', hidden: true });
    // covers the window, so pointing at a frame or a link does nothing but point
    const shield = make('div', { className: 'shield' }, outline, bar);
    const close = showOverlay(CSS, shield);

    const pickable = (element: Element | null): element is HTMLElement =>
      element instanceof HTMLElement && element !== document.body && element !== document.documentElement && !element.hasAttribute('data-rainy');

    function aim(element: Element | null) {
      if (!pickable(element)) return;
      target = element;
      const { left, top, width, height } = element.getBoundingClientRect();
      Object.assign(outline.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
      outline.hidden = false;
      wider.disabled = !pickable(element.parentElement);
    }
    /** What's pinned to the screen can't be scrolled out from under the bar. Moves once, or Cancel would be hard to catch. */
    function makeWay() {
      if (!target || !isPinned(target)) return;
      const ours = bar.getBoundingClientRect();
      const theirs = target.getBoundingClientRect();
      const covers = ours.left < theirs.right && ours.right > theirs.left && ours.top < theirs.bottom && ours.bottom > theirs.top;
      if (covers) bar.classList.add('up');
    }
    const under = ({ clientX, clientY }: MouseEvent) => document.elementsFromPoint(clientX, clientY).find(pickable) ?? null;
    const onBar = (event: Event) => event.composedPath().includes(bar);

    shield.onmousemove = (event) => {
      if (chosen || (onBar(event) && bar.classList.contains('up'))) return;
      aim(under(event));
      makeWay();
    };
    shield.onclick = (event) => {
      if (onBar(event)) return;
      aim(under(event));
      if (!target) return;
      chosen = true;
      hint.textContent = 'Hide this on every visit?';
      confirm.hidden = wider.hidden = false;
      confirm.focus();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopImmediatePropagation();
      finish(null);
    };
    // the outline would drift off its target
    const onScroll = () => aim(target);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);

    function finish(result: HTMLElement | null) {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
      close();
      resolve(result);
    }
  });
}
