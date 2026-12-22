import { clicksOn, expect, SITE, test, weatherOf } from './fixtures';

const BANNERS = { 'accept-only': '#zz1', modal: '#zz1', shadow: '#host > div', framed: '#holder' };

for (const [name, selector] of Object.entries(BANNERS)) {
  test(`hides ${name} without accepting`, async ({ context, worker }) => {
    const page = await context.newPage();
    await page.goto(`${SITE}/${name}.html`);
    const banner = name === 'shadow' ? page.getByText('We use cookies') : page.locator(selector);
    await expect(banner).toBeVisible();
    await expect(banner).toBeHidden();
    await expect.poll(() => weatherOf(worker, page)).toBe('hidden');
    expect(await clicksOn(page)).toEqual([]);
  });
}

test('gives scrolling back and removes the shade', async ({ context }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/accept-only.html`);
  await expect(page.locator('#zz1')).toBeHidden();
  await expect(page.locator('#shade')).toBeHidden();
  await page.mouse.move(300, 300);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

for (const name of ['login', 'newsletter']) {
  test(`leaves a ${name} box alone`, async ({ context, worker }) => {
    const page = await context.newPage();
    await page.goto(`${SITE}/${name}.html`);
    await page.waitForTimeout(6000);
    await expect(page.locator('#box')).toBeVisible();
    expect(await weatherOf(worker, page)).toBe('clear');
  });
}
