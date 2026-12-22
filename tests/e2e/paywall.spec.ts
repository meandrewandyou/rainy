import type { Page } from '@playwright/test';
import { clicksOn, expect, OTHER_SITE, SITE, test, weatherOf } from './fixtures';

const card = (page: Page) => page.getByRole('alertdialog', { name: 'Rainy' });

for (const name of ['paywall', 'paywall-german', 'paywall-settings', 'paywall-framed', 'paywall-modal']) {
  test(`calls out ${name} and leaves it alone`, async ({ context, worker }) => {
    const page = await context.newPage();
    await page.goto(`${SITE}/${name}.html`);
    await expect(card(page)).toContainText('pay to reject the cookies');
    await expect.poll(() => weatherOf(worker, page)).toBe('paywall');
    await expect(page.locator(name === 'paywall-framed' ? '#holder' : '#zz1')).toBeVisible();
    expect(await clicksOn(page)).not.toContain('accept');
    expect(await clicksOn(page)).not.toContain('pay');
    // proves the card can really be clicked, even over a modal
    await card(page).getByRole('button', { name: 'Stay anyway' }).click();
    await expect(card(page)).toBeHidden();
  });
}

for (const name of ['paywall-lookalike', 'paywall-free-inside']) {
  test(`takes the free way out of ${name}`, async ({ context }) => {
    const page = await context.newPage();
    await page.goto(`${SITE}/${name}.html`);
    await expect.poll(async () => (await clicksOn(page)).at(-1)).toBe('reject');
    await page.waitForTimeout(1500);
    await expect(card(page)).toBeHidden();
  });
}

test('remembers "Stay anyway" for that site only', async ({ context, worker }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/paywall.html`);
  await card(page).getByRole('button', { name: 'Stay anyway' }).click();
  await page.reload();
  await expect.poll(() => weatherOf(worker, page)).toBe('paywall');
  await expect(card(page)).toBeHidden();
  await page.goto(`${OTHER_SITE}/paywall.html`);
  await expect(card(page)).toBeVisible();
});

test('"Get me out of here" goes back', async ({ context }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/clean.html`);
  await page.goto(`${SITE}/paywall.html`);
  await card(page).getByRole('button', { name: 'Get me out of here' }).click();
  await expect(page).toHaveURL(/clean/);
});

test('"Get me out of here" closes a tab with nowhere to go back to', async ({ context }) => {
  const opener = await context.newPage();
  await opener.goto(`${SITE}/clean.html`);
  const opened = context.waitForEvent('page');
  await opener.evaluate(() => void window.open('paywall.html', '_blank', 'noopener'));
  const page = await opened;
  const closed = page.waitForEvent('close');
  await card(page).getByRole('button', { name: 'Get me out of here' }).click();
  await closed;
});
