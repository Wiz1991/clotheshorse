// Every test gets its own container of the built image, so the screens can run at the same time. Start with scripts/e2e.sh.
import { defineConfig, devices } from '@playwright/test';
import { zoneAt } from './tests/e2e/support/time.ts';

// the server, the browsers and the scenarios themselves agree on the hour
process.env.E2E_TZ ??= zoneAt(12);
process.env.TZ = process.env.E2E_TZ;

const laptop = devices['Desktop Chrome'];
const iphone = devices['iPhone 15'];
const iphoneSe = devices['iPhone SE'];
const ipad = { ...devices['iPad (gen 7)'], defaultBrowserType: 'webkit' as const };

const SERVER = 'server.spec.ts';

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  globalSetup: './tests/e2e/setup.ts',
  fullyParallel: true,
  workers: process.env.E2E_WORKERS ? Number(process.env.E2E_WORKERS) : 6,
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
    // what does not depend on a screen
    { name: 'server', testMatch: SERVER, use: laptop },
    {
      name: 'laptop',
      testIgnore: SERVER,
      use: { ...laptop, viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'iphone',
      testIgnore: SERVER,
      use: { ...iphone, viewport: { width: 390, height: 844 } },
    },
    // only looks at what a very small screen can break
    {
      name: 'iphone-se',
      testMatch: ['screens.spec.ts', 'today.spec.ts'],
      use: { ...iphoneSe, viewport: { width: 320, height: 568 } },
    },
    {
      name: 'ipad',
      testIgnore: SERVER,
      use: { ...ipad, viewport: { width: 810, height: 1080 } },
    },
    // the slow ones do nothing here that upright does not; screens.spec.ts still looks at them
    {
      name: 'ipad-wide',
      testIgnore: [SERVER, 'add.spec.ts', 'pictures.spec.ts'],
      use: { ...ipad, viewport: { width: 1080, height: 810 } },
    },
  ],
});
