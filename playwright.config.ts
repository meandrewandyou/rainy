import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  // the tests mostly wait for pages, so they share the machine well
  workers: '75%',
  reporter: 'list',
  webServer: { command: 'node tests/serve.mjs', url: 'http://localhost:4178/clean.html', reuseExistingServer: true },
});
