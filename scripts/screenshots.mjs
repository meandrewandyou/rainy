// Takes the README's pictures from the sample pages. Run with `npm run screenshots`.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const path = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const extension = path('.output/chrome-mv3');
const site = 'http://news.example:4178';

const server = spawn('node', [path('tests/serve.mjs')], { stdio: 'ignore' });
const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  executablePath: process.env.RAINY_CHROMIUM,
  deviceScaleFactor: 2,
  args: [
    `--disable-extensions-except=${extension}`,
    `--load-extension=${extension}`,
    '--host-resolver-rules=MAP news.example 127.0.0.1',
  ],
});
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const extensionId = new URL(worker.url()).host;

async function popup(sample, title, colorScheme = 'light') {
  const page = await context.newPage();
  await page.goto(`${site}/${sample}.html`);
  const tab = await worker.evaluate(async (url) => (await chrome.tabs.query({})).find((t) => t.url === url).id, page.url());
  const view = await context.newPage();
  await view.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
  await view.setViewportSize({ width: 340, height: 360 });
  await view.goto(`chrome-extension://${extensionId}/popup.html?tab=${tab}`);
  await view.getByRole('heading', { name: title }).waitFor();
  await view.waitForTimeout(1200); // let the weather settle
  return (await view.screenshot()).toString('base64');
}

try {
  const popups = await Promise.all([
    popup('unknown-reject', 'Cookies rejected'),
    popup('paywall', 'Pay to say no'),
    popup('onetrust', 'Cookies rejected', 'dark'),
  ]);
  const sheet = await context.newPage();
  await sheet.setViewportSize({ width: 1100, height: 400 });
  await sheet.setContent(
    `<style>body{margin:0;padding:20px;display:flex;gap:20px;background:none}img{width:340px;border-radius:22px}</style>` +
      popups.map((data) => `<img src="data:image/png;base64,${data}">`).join(''),
  );
  await sheet.screenshot({ path: path('docs/popup.png'), omitBackground: true });

  const wall = await context.newPage();
  await wall.setViewportSize({ width: 1500, height: 480 });
  await wall.goto(`${site}/paywall.html`);
  await wall.getByRole('alertdialog', { name: 'Rainy' }).waitFor();
  await wall.waitForTimeout(800);
  await wall.screenshot({ path: path('docs/pay-wall.png') });
} finally {
  await context.close();
  server.kill();
}
