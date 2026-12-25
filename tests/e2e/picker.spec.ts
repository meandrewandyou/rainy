import { clicksOn, expect, SITE, test } from './fixtures';
import { openPopup } from './popup';

test('hides what the user points at, on every visit, until they undo it', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/stubborn.html`);
  const popup = await openPopup(context, worker, extensionId, page);
  await popup.getByRole('button', { name: 'Hide something yourself' }).click();

  const bar = page.getByRole('dialog', { name: 'Rainy' });
  await expect(bar).toBeVisible();
  const { x, y } = (await page.locator('#inner').boundingBox())!;
  await page.bringToFront();
  await page.mouse.click(x + 20, y + 8);
  await bar.getByRole('button', { name: 'Select more' }).click();
  await bar.getByRole('button', { name: 'Hide it' }).click();
  await expect(page.locator('#promo')).toBeHidden();
  await expect(bar).toBeHidden();
  expect(await clicksOn(page)).toEqual([]);

  await page.reload();
  await expect(page.locator('#promo')).toBeHidden();

  const settings = await context.newPage();
  await settings.goto(`chrome-extension://${extensionId}/options.html`);
  await settings.getByRole('button', { name: 'Show again: localhost' }).click();
  await expect(page.locator('#promo')).toBeVisible();
});

test('Escape cancels, and undo forgets the pick', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/stubborn.html`);
  const startPicking = async () => {
    const popup = await openPopup(context, worker, extensionId, page);
    await popup.getByRole('button', { name: 'Hide something yourself' }).click();
    await page.bringToFront();
  };
  const bar = page.getByRole('dialog', { name: 'Rainy' });

  await startPicking();
  await expect(bar).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bar).toBeHidden();
  await expect(page.locator('#promo')).toBeVisible();

  await startPicking();
  await expect(bar).toBeVisible();
  const { x, y } = (await page.locator('#promo').boundingBox())!;
  await page.mouse.click(x + 5, y + 5);
  await bar.getByRole('button', { name: 'Hide it' }).click();
  await expect(page.locator('#promo')).toBeHidden();
  const popup = await openPopup(context, worker, extensionId, page);
  await popup.getByRole('button', { name: 'Show the banner again' }).click();
  await expect(page.locator('#promo')).toBeVisible();
});

test('the picker gets out of the way of a banner beneath it, once', async ({ context, worker, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/stubborn.html`);
  const popup = await openPopup(context, worker, extensionId, page);
  await popup.getByRole('button', { name: 'Hide something yourself' }).click();
  const bar = page.getByRole('dialog', { name: 'Rainy' });
  await expect(bar).toBeVisible();
  await page.bringToFront();
  await bar.evaluate((element) => Promise.all(element.getAnimations().map(({ finished }) => finished)));

  const { x, y, width, height } = (await page.locator('#inner').boundingBox())!;
  await page.mouse.click(x + width / 2, y + height / 2);
  await expect(bar.getByRole('button', { name: 'Hide it' })).toBeVisible();
  const { y: top } = (await bar.boundingBox())!;
  expect(top).toBeLessThan(100);
  await bar.getByRole('button', { name: 'Cancel' }).click();
  await expect(bar).toBeHidden();
  await expect(page.locator('#promo')).toBeVisible();
});
