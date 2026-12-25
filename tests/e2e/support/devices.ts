// More phones, laptops and tablets than the one page a test starts with.
import type { Browser, BrowserContext, TestInfo } from '@playwright/test';
import type { Dresser } from './dresser.ts';
import { testZone } from './time.ts';

type ContextOptions = NonNullable<Parameters<Browser['newContext']>[0]>;

export function signInBrowser(context: BrowserContext, dresser: Dresser) {
  const [name] = dresser.cookie.split('=');
  const value = dresser.cookie.slice(name.length + 1);
  return context.addCookies([{ name, value, url: dresser.url, httpOnly: true, sameSite: 'Lax' }]);
}

const openContext = (browser: Browser, dresser: Dresser, options: ContextOptions = {}) =>
  browser.newContext({
    locale: 'en-GB',
    timezoneId: testZone(),
    ...options,
    baseURL: dresser.url,
  });

/** The kind of screen this test runs on. */
const screenOf = (testInfo: TestInfo) => testInfo.project.use as ContextOptions;

/** Another device of the owner. */
export async function openSignedInDevice(browser: Browser, dresser: Dresser, testInfo?: TestInfo) {
  const context = await openContext(browser, dresser, testInfo && screenOf(testInfo));
  await signInBrowser(context, dresser);
  return context.newPage();
}

/** A device of somebody who is not signed in, or that is about to become a tablet. */
export async function openSignedOutDevice(
  browser: Browser,
  dresser: Dresser,
  testInfo: TestInfo,
  options: ContextOptions = {},
) {
  const context = await openContext(browser, dresser, { ...screenOf(testInfo), ...options });
  return context.newPage();
}

/** The screen of a tablet that hangs on a wall. */
export const WALL_SCREEN = { viewport: { width: 810, height: 1080 } };
