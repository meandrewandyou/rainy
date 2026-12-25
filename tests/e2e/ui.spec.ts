import { expect, SITE, test } from './fixtures';
import { openPopup } from './popup';

test('popup turns Rainy off for a site, and settings turn it back on', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/unknown-reject.html`);
  const popup = await openPopup(context, worker, extensionId, page);
  await expect(popup.getByRole('heading', { name: 'Cookies rejected' })).toBeVisible();

  await popup.getByRole('switch').uncheck();
  await expect(popup.getByRole('heading', { name: 'Off on this site' })).toBeVisible();
  await popup.getByRole('button', { name: 'Reload page to apply' }).click();
  await page.waitForTimeout(4000);
  await expect(page.locator('#zz1')).toBeVisible();

  const settings = await context.newPage();
  await settings.goto(`chrome-extension://${extensionId}/options.html`);
  await settings.getByRole('button', { name: 'Turn on: localhost' }).click();
  await page.reload();
  await expect(page.locator('#zz1')).toBeHidden();
});

test('popup brings a hidden banner back', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/accept-only.html`);
  await expect(page.locator('#zz1')).toBeHidden();
  const popup = await openPopup(context, worker, extensionId, page);
  await popup.getByRole('button', { name: 'Show the banner again' }).click();
  await expect(page.locator('#zz1')).toBeVisible();
  await page.waitForTimeout(3500);
  await expect(page.locator('#zz1')).toBeVisible();
});

test('"Only hide" never clicks', async ({ context, extensionId }) => {
  const settings = await context.newPage();
  await settings.goto(`chrome-extension://${extensionId}/options.html`);
  await settings.getByRole('radio', { name: /Only hide/ }).check();
  const page = await context.newPage();
  await page.goto(`${SITE}/onetrust.html`);
  await expect(page.locator('#onetrust-banner-sdk')).toBeHidden();
  expect(await page.evaluate(() => (window as any).clicks)).toEqual([]);
});

test('drops run down the glass a few at a time, vanish, and form again', async ({ context, extensionId }) => {
  const settings = await context.newPage();
  await settings.goto(`chrome-extension://${extensionId}/options.html`);
  const running = () => settings.evaluate(() => document.getAnimations().filter(({ id }) => id === 'run').length);
  await expect.poll(running).toBeGreaterThan(1);
  const drops = settings.locator('i.drop');
  await expect(settings.locator('i.drop.motion-safe\\:animate-condense').first()).toBeAttached({ timeout: 20_000 });
  await expect(drops).toHaveCount(17);
});

test('drops keep still for people who ask for less motion', async ({ context, extensionId }) => {
  const settings = await context.newPage();
  await settings.emulateMedia({ reducedMotion: 'reduce' });
  await settings.goto(`chrome-extension://${extensionId}/options.html`);
  await expect(settings.locator('i.drop')).toHaveCount(17);
  // Chrome would shrink this to 12px if it could
  await expect(settings.locator('body')).toHaveCSS('font-size', '15px');
  await settings.waitForTimeout(3000);
  expect(await settings.evaluate(() => document.getAnimations().length)).toBe(0);
});
