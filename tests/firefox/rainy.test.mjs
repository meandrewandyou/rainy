import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';
import { launchFirefox, sleep, until } from './browser.mjs';

const SITE = 'http://localhost:4178';
/** The same pages as another site, for tests that change how Rainy treats a whole site. */
const OTHER_SITE = 'http://127.0.0.1:4178';
let firefox;
let server;

before(async () => {
  server = spawn('node', [fileURLToPath(new URL('../serve.mjs', import.meta.url))], { stdio: 'ignore' });
  await until(() => fetch(`${SITE}/clean.html`).then((r) => r.ok, () => false), Boolean, 'the sample pages');
  firefox = await launchFirefox();
  console.log(`Firefox ${firefox.version}`);
});
after(async () => {
  await firefox?.quit();
  server?.kill();
});

const overlay = (name) => `document.querySelector('div[data-rainy]')?.shadowRoot?.querySelector('${name}')`;
const button = (scope, text) => `[...(${scope} ?? document.createElement('i')).querySelectorAll('button')].find((b) => b.innerText === ${JSON.stringify(text)})`;
const isVisible = (page, selector) =>
  page.run(`document.querySelector('${selector}')?.checkVisibility({ visibilityProperty: true }) ?? false`);
const cardText = (page) => page.run(`${overlay('.card')}?.innerText ?? ''`);
const clicks = (page) => page.run('window.clicks');
const saysPay = (text) => text.includes('pay to reject the cookies');

const test = (name, body) =>
  it(name, { timeout: 40_000 }, async () => {
    const opened = [];
    const track = (open) => async (...args) => {
      const page = await open(...args);
      opened.push(page);
      return page;
    };
    try {
      await body({ open: track(firefox.open), openOwn: track(firefox.openOwn) });
    } finally {
      for (const page of opened) await page.close().catch(() => {});
    }
  });

describe('Rainy in Firefox', { concurrency: 5 }, () => {
  for (const name of ['onetrust', 'unknown-reject', 'appconsent']) {
    test(`rejects on ${name}`, async ({ open }) => {
      const page = await open(`${SITE}/${name}.html`);
      await until(() => clicks(page), (seen) => seen.length > 0, 'a click');
      await sleep(1000);
      assert.deepEqual(await clicks(page), ['reject']);
    });
  }

  for (const [name, selector] of Object.entries({ 'accept-only': '#zz1', modal: '#zz1', framed: '#holder' })) {
    test(`hides ${name} without accepting`, async ({ open }) => {
      const page = await open(`${SITE}/${name}.html`);
      assert.equal(await isVisible(page, selector), true);
      await until(() => isVisible(page, selector), (visible) => !visible, 'the banner to go');
      assert.deepEqual(await clicks(page), []);
      if (name === 'accept-only') {
        assert.equal(await isVisible(page, '#shade'), false);
        assert.notEqual(await page.run('getComputedStyle(document.body).overflowY'), 'hidden');
      }
    });
  }

  test('hides a banner inside a shadow root', async ({ open }) => {
    const page = await open(`${SITE}/shadow.html`);
    await until(() => page.run('host.shadowRoot.firstElementChild.checkVisibility()'), (visible) => !visible, 'the banner to go');
  });

  for (const name of ['login', 'newsletter']) {
    test(`leaves a ${name} box alone`, async ({ open }) => {
      const page = await open(`${SITE}/${name}.html`);
      await sleep(6000);
      assert.equal(await isVisible(page, '#box'), true);
    });
  }

  for (const name of ['paywall', 'paywall-german', 'paywall-trial', 'paywall-settings', 'paywall-framed', 'paywall-framed-settings', 'paywall-sourcepoint', 'paywall-modal']) {
    test(`calls out ${name} and leaves it alone`, async ({ open }) => {
      const page = await open(`${SITE}/${name}.html`);
      await until(() => cardText(page), saysPay, 'the card');
      assert.equal(await isVisible(page, /framed|sourcepoint/.test(name) ? '#holder' : '#zz1'), true);
      const seen = await clicks(page);
      assert.ok(!seen.includes('accept') && !seen.includes('pay'), `clicked ${seen}`);
    });
  }

  for (const name of ['paywall-lookalike', 'paywall-free-inside']) {
    test(`takes the free way out of ${name}`, async ({ open }) => {
      const page = await open(`${SITE}/${name}.html`);
      await until(() => clicks(page), (seen) => seen.at(-1) === 'reject', 'the rejection');
      await sleep(1500);
      assert.equal(await cardText(page), '');
    });
  }

  test('stays quiet when settings offer a "Reject" per purpose', async ({ open }) => {
    const page = await open(`${SITE}/paywall-per-purpose.html`);
    await until(() => clicks(page), (seen) => seen.length > 0, 'the settings to open');
    await sleep(3000);
    assert.deepEqual(await clicks(page), ['settings']);
    assert.equal(await cardText(page), '');
  });

  test('comes back from a refusal that leads to a payment page', async ({ open }) => {
    const page = await open(`${OTHER_SITE}/toll.html`);
    await until(() => cardText(page).catch(() => ''), saysPay, 'the card', 20_000);
    assert.match(await page.run('location.href'), /toll/);
  });
});

// these share Rainy's settings, so they take turns
describe('Rainy\'s own pages in Firefox', { concurrency: 1 }, () => {
  /** Opens the popup as a page of its own, pointed at another tab. */
  const popupFor = async (openOwn, page) => {
    const url = await page.run('location.href');
    const finder = await openOwn('options.html');
    const id = await until(
      () => finder.run(`browser.tabs.query({}).then((tabs) => tabs.find((tab) => tab.url === ${JSON.stringify(url)})?.id)`),
      Boolean,
      'the tab',
    );
    return openOwn(`popup.html?tab=${id}`);
  };
  const heading = (page) => page.run(`document.querySelector('h1')?.innerText ?? ''`);

  test('"Get me out of here" goes back', async ({ open }) => {
    const page = await open(`${SITE}/clean.html`);
    await page.goto(`${SITE}/paywall.html`);
    await until(() => cardText(page), saysPay, 'the card');
    await page.click(button(overlay('.card'), 'Get me out of here'));
    await until(() => page.run('location.href').catch(() => ''), (url) => url.includes('clean'), 'the page before');
  });

  test('"Stay anyway" is remembered, until settings undo it', async ({ open, openOwn }) => {
    const page = await open(`${SITE}/paywall-modal.html`);
    await until(() => cardText(page), saysPay, 'the card');
    await page.click(button(overlay('.card'), 'Stay anyway'));
    await until(() => cardText(page), (text) => text === '', 'the card to go');
    const settings = await openOwn('options.html');
    await settings.click(button('document', 'Warn me again'));
    await until(() => settings.run('browser.storage.local.get("stayedSites")'), ({ stayedSites }) => stayedSites.length === 0, 'settings');
  });

  test('popup turns Rainy off for a site, and settings turn it back on', async ({ open, openOwn }) => {
    const page = await open(`${SITE}/unknown-reject.html`);
    await until(() => clicks(page), (seen) => seen.length > 0, 'the rejection');
    const popup = await popupFor(openOwn, page);
    await until(() => heading(popup), (text) => text === 'Cookies rejected', 'the news');
    await popup.click('document.querySelector("[role=switch]")');
    await until(() => heading(popup), (text) => text === 'Off on this site', 'the news');
    await page.front();
    await page.reload();
    await sleep(4000);
    assert.equal(await isVisible(page, '#zz1'), true);
    const settings = await openOwn('options.html');
    await settings.click(button('document', 'Turn on'));
    await until(() => settings.run('browser.storage.local.get("offSites")'), ({ offSites }) => offSites.length === 0, 'settings');
  });

  test('hides what the user points at, on every visit', async ({ open, openOwn }) => {
    const page = await open(`${SITE}/stubborn.html`);
    const popup = await popupFor(openOwn, page);
    await popup.click(button('document', 'Hide something yourself'));
    await page.front();
    await until(() => page.run(`Boolean(${overlay('.bar')})`), Boolean, 'the picker');
    await sleep(600); // it slides in, and ends up over the middle of the banner
    await page.click('document.querySelector("#inner")');
    await page.click(button(overlay('.bar'), 'Select more'));
    await page.click(button(overlay('.bar'), 'Hide it'));
    await until(() => isVisible(page, '#promo'), (visible) => !visible, 'it to go');
    await page.reload();
    await until(() => isVisible(page, '#promo'), (visible) => !visible, 'it to stay gone');
    assert.deepEqual(await clicks(page), []);
  });
});
