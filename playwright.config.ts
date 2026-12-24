import { defineConfig, devices } from '@playwright/test';
import { zoneAt } from './tests/e2e/dresser.ts';

// Every test gets its own container of the built image, so the screens can run at the same time. `server` holds what does not depend on a screen, `iphone-se` only looks at what a very small screen can break. Start with scripts/e2e.sh.
process.env.TZ = process.env.E2E_TZ ??= zoneAt(12); // the server, the browsers and the scenarios themselves agree on the hour
const iphone = devices['iPhone 15'];
const ipad = { ...devices['iPad (gen 7)'], defaultBrowserType: 'webkit' as const };
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  globalSetup: './tests/e2e/setup.ts',
  fullyParallel: true,
  workers: process.env.E2E_WORKERS ? +process.env.E2E_WORKERS : 6,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 8000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    locale: 'en-GB',
    timezoneId: process.env.E2E_TZ,
    actionTimeout: 8000,
    navigationTimeout: 15_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'server', testMatch: 'server.spec.ts', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'laptop',
      testIgnore: 'server.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'iphone',
      testIgnore: 'server.spec.ts',
      use: { ...iphone, viewport: { width: 390, height: 844 } },
    },
    {
      name: 'iphone-se',
      testMatch: ['screens.spec.ts', 'today.spec.ts'],
      use: { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } },
    },
    {
      name: 'ipad',
      testIgnore: 'server.spec.ts',
      use: { ...ipad, viewport: { width: 810, height: 1080 } },
    },
    {
      name: 'ipad-wide',
      testIgnore: ['server.spec.ts', 'add.spec.ts', 'pictures.spec.ts'],
      /* the slow ones do nothing here that upright does not; screens.spec.ts still looks at them */ use: {
        ...ipad,
        viewport: { width: 1080, height: 810 },
      },
    },
  ],
});
