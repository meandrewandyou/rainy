import type { Page } from '@playwright/test';
import { expect, SITE, test } from './fixtures';

/** Playwright can't see into incognito windows, so these ask one of Rainy's own pages to. */
const evaluate = <T>(own: Page, body: string, arg?: unknown) =>
  own.evaluate(`(async (arg) => { ${body} })(${JSON.stringify(arg)})`) as Promise<T>;
const inPage = <T>(own: Page, tab: number, expression: string, world = 'MAIN') =>
  evaluate<T>(
    own,
    `const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: arg.tab }, world: arg.world, func: ${`() => (${expression})`} });
     return result;`,
    { tab, world },
  );
const openIncognito = (own: Page, page: string) =>
  evaluate<number>(own, `return (await chrome.windows.create({ incognito: true, url: arg })).tabs[0].id;`, `${SITE}/${page}.html`);
const closeWindowOf = (own: Page, tab: number) =>
  evaluate<void>(own, `await chrome.windows.remove((await chrome.tabs.get(arg)).windowId);`, tab);
const card = `document.querySelector('div[data-rainy]')?.shadowRoot?.querySelector('.card')`;

test('works in incognito once allowed, and forgets what happened there', async ({ context, extensionId }) => {
  const settings = await context.newPage();
  await settings.goto(`chrome-extension://${extensionId}/options.html`);
  await expect(settings.getByRole('button', { name: 'Open browser settings' })).toBeVisible();

  // what "Allow in Incognito" does. It restarts the extension.
  const extensions = await context.newPage();
  await extensions.goto('chrome://extensions');
  await extensions.evaluate(async (id) => {
    const { developerPrivate } = (globalThis as any).chrome;
    // or an unpacked extension wouldn't start again
    await developerPrivate.updateProfileConfiguration({ inDeveloperMode: true });
    await developerPrivate.updateExtensionConfiguration({ extensionId: id, incognitoAccess: true });
  }, extensionId);
  const own = await context.newPage();
  await expect(async () => {
    await own.goto(`chrome-extension://${extensionId}/options.html`);
  }).toPass();
  await expect(own.getByText('Rainy works there too.')).toBeVisible();

  const rejecting = await openIncognito(own, 'unknown-reject');
  await expect.poll(() => inPage(own, rejecting, 'window.clicks')).toEqual(['reject']);

  // stay on a pay wall, and turn Rainy off for the site
  const walled = await openIncognito(own, 'paywall');
  await expect.poll(() => inPage(own, walled, `Boolean(${card})`)).toBe(true);
  await inPage(own, walled, `${card}.querySelectorAll('button')[1].click()`);
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html?tab=${walled}`);
  await popup.getByRole('switch').uncheck();
  await expect(popup.getByRole('heading', { name: 'Off on this site' })).toBeVisible();

  type Kept = { privateSettings?: { offSites: string[]; stayedSites: string[] }; privateTolledSites?: string[] };
  const inMemory = () => evaluate<Kept>(own, 'return chrome.storage.session.get();');
  const onDisk = () => evaluate<object>(own, 'return chrome.storage.local.get();');
  await expect.poll(async () => (await inMemory()).privateSettings).toEqual({ offSites: ['localhost'], stayedSites: ['localhost'] });
  expect(await onDisk()).toEqual({});

  // another incognito page keeps to it, a normal one knows nothing of it
  const quiet = await openIncognito(own, 'unknown-reject');
  const normal = await context.newPage();
  await normal.goto(`${SITE}/unknown-reject.html`);
  await expect.poll(() => normal.evaluate(() => (window as any).clicks)).toEqual(['reject']);
  await normal.waitForTimeout(2000);
  expect(await inPage(own, quiet, 'window.clicks')).toEqual([]);

  await closeWindowOf(own, quiet);
  await closeWindowOf(own, walled);
  expect((await inMemory()).privateSettings).toBeDefined();
  await closeWindowOf(own, rejecting);
  await expect.poll(async () => (await inMemory()).privateSettings).toBeUndefined();
  expect(await onDisk()).toEqual({});
});
