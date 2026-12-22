/** Looks shared by everything Rainy draws on top of a web page. */
export const OVERLAY_CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.glass {
  position: fixed; z-index: 2147483647; margin: 0; border: 0;
  font: 500 15px/1.45 -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
  letter-spacing: -.006em; color: #0b2c4d;
  background:
    radial-gradient(120% 90% at 100% 0%, rgb(255 246 214 / .75), transparent 55%),
    linear-gradient(165deg, rgb(176 218 250 / .86), rgb(231 244 254 / .9));
  -webkit-backdrop-filter: blur(24px) saturate(1.6); backdrop-filter: blur(24px) saturate(1.6);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .9), inset 0 0 0 1px rgb(255 255 255 / .45),
    0 18px 50px -12px rgb(11 60 110 / .45), 0 2px 6px rgb(11 60 110 / .14);
}
.glass button {
  font: 600 14px/1 inherit; font-family: inherit; letter-spacing: inherit; color: #0b2c4d; cursor: pointer;
  min-height: 38px; padding: 0 16px; border: 0; border-radius: 19px;
  background: rgb(255 255 255 / .55); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .7);
}
.glass button:hover { background: rgb(255 255 255 / .85); }
.glass button.main { color: #fff; background: #0a5fb4; box-shadow: inset 0 1px 0 rgb(255 255 255 / .3); }
.glass button.main:hover { background: #084e95; }
.glass button:disabled { opacity: .45; cursor: default; }
.glass button:focus-visible { outline: 3px solid #0a5fb4; outline-offset: 2px; }
@media (prefers-reduced-motion: no-preference) {
  .glass { animation: arrive .45s cubic-bezier(.2, .9, .3, 1.1); }
  @keyframes arrive { from { opacity: 0; transform: translateY(var(--from, 14px)); } }
}`;

/**
 * Puts a panel on top of the page, out of reach of the page's own styles.
 * The top layer keeps it above any z-index, and going inside an open modal keeps it clickable.
 */
export function showOverlay(css: string, panel: HTMLElement) {
  const host = document.createElement('div');
  host.setAttribute('data-rainy', '');
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = OVERLAY_CSS + css;
  root.append(style, panel);
  const modals = document.querySelectorAll('dialog:modal');
  (modals[modals.length - 1] ?? document.documentElement).append(host);
  panel.popover = 'manual';
  panel.showPopover();
  return () => host.remove();
}

export function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}
