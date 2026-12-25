import { beforeAll, expect, it } from 'vitest';
import { selectorFor } from '../../src/page/selector';

beforeAll(() => {
  globalThis.CSS ??= {} as typeof CSS;
  CSS.escape ??= (text) => text.replace(/[^\w-]/g, '\\$&');
});

it.each([
  ['<div id="cookie-bar" data-x></div>', '#cookie-bar'],
  ['<div class="bar" data-x></div><div></div>', 'div.bar'],
  ['<div class="css-1x2y3z notice" data-x></div>', 'div.notice'],
  ['<cookie-notice data-x></cookie-notice>', 'cookie-notice'],
  ['<div></div><div id="r1234" data-x></div>', 'body > div:nth-of-type(2)'],
  ['<section id="s"><p></p><p data-x></p></section>', '#s > p:nth-of-type(2)'],
])('names %s', (html, selector) => {
  document.body.innerHTML = html;
  const element = document.querySelector('[data-x]')!;
  expect(selectorFor(element)).toBe(selector);
  expect([...document.querySelectorAll(selector)]).toEqual([element]);
});
