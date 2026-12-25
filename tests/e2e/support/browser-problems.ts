import type { Page } from '@playwright/test';

/** What went wrong quietly in the browser of a test. */
export interface Problems {
  list: string[];
  /** These are expected in this test. */
  allow: (...patterns: RegExp[]) => void;
}

/** Chromium drops what it is loading when a network appears or goes on this computer, and every container of another test brings one. A page that does not get over that still fails its test. */
const OF_THIS_COMPUTER = /ERR_NETWORK_CHANGED/;
/** WebKit says this when a page is left or loaded again while something still uses the cache. Probably pictures that are kept for later, which the next visit goes on with. */
const LEFT_TOO_SOON = /Cache API operation failed: Context is stopped/;

/** Collect console errors, crashes and failed requests of a page. */
export function recordProblems(page: Page, list: string[]) {
  page.on('console', message => {
    const isHarmless = [OF_THIS_COMPUTER, LEFT_TOO_SOON].some(known => known.test(message.text()));
    if (message.type() === 'error' && !isHarmless) {
      list.push(`console: ${message.text()} ${message.location().url ?? ''}`);
    }
  });
  page.on('pageerror', error => {
    list.push(`crash: ${error.message}`);
  });
  page.on('response', response => {
    if (response.status() >= 400) {
      const { pathname } = new URL(response.url());
      list.push(`${response.status()} ${response.request().method()} ${pathname}`);
    }
  });
  page.on('requestfailed', request => {
    const reason = request.failure()?.errorText ?? '';
    const wasGivenUp = /abort|cancel/i.test(reason) || OF_THIS_COMPUTER.test(reason);
    if (!wasGivenUp && !request.url().includes('/api/events')) {
      list.push(`failed: ${request.method()} ${request.url()} ${reason}`);
    }
  });
}
