import { clicksOn, expect, SITE, test, weatherOf } from './fixtures';

for (const name of ['onetrust', 'unknown-reject', 'appconsent']) {
  test(`rejects on ${name}`, async ({ context, worker }) => {
    const page = await context.newPage();
    await page.goto(`${SITE}/${name}.html`);
    await expect.poll(() => clicksOn(page)).toEqual(['reject']);
    await expect.poll(() => weatherOf(worker, page)).toBe('rejected');
  });
}

test('does nothing on a page without a banner', async ({ context, worker }) => {
  const page = await context.newPage();
  await page.goto(`${SITE}/clean.html`);
  await page.waitForTimeout(3000);
  expect(await weatherOf(worker, page)).toBe('clear');
});
