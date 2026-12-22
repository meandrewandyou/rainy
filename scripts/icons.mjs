// Draws public/icon/*.png: a raindrop holding the sky. Run with `node scripts/icons.mjs`.
import { chromium } from '@playwright/test';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="100%" height="100%">
  <defs>
    <linearGradient id="sky" x1=".3" y1="0" x2=".6" y2="1">
      <stop offset="0" stop-color="#1f7fd4"/><stop offset=".55" stop-color="#63b4f0"/><stop offset="1" stop-color="#d9f0ff"/>
    </linearGradient>
    <radialGradient id="sun" cx=".78" cy=".72" r=".5"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d5ca8"/><stop offset="1" stop-color="#5aa9e6"/></linearGradient>
  </defs>
  <path id="d" d="M64 5C78 30 106 52 106 81a42 42 0 0 1-84 0C22 52 50 30 64 5Z" fill="url(#sky)"/>
  <path d="M64 5C78 30 106 52 106 81a42 42 0 0 1-84 0C22 52 50 30 64 5Z" fill="url(#sun)"/>
  <path d="M64 8.500C78 33 104 53 104 81a40 40 0 0 1-80 0C24 53 50 33 64 8.500Z" fill="none" stroke="url(#rim)" stroke-width="4"/>
  <path d="M37 80c0-12 6-22 14-31" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".92"/>
</svg>`;

const browser = await chromium.launch({ executablePath: process.env.RAINY_CHROMIUM });
for (const size of [16, 32, 48, 128]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>*{margin:0}svg{display:block}</style>${svg}`);
  await page.screenshot({ path: new URL(`../public/icon/${size}.png`, import.meta.url).pathname, omitBackground: true });
}
await browser.close();
