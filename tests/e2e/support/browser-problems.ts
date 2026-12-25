import type { Page } from '@playwright/test';

/** What went wrong quietly in the browser of a test. */
export interface Problems {
  list: string[];
  /** These are expected in this test. */
  allow: (...patterns: RegExp[]) => void;
}

/** Collect console errors, crashes and failed requests of a page. */
export function recordProblems(page: Page, list: string[]) {
  page.on('console', message => {
    if (message.type() === 'error') {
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
    const wasGivenUp = /abort|cancel/i.test(reason);
    if (!wasGivenUp && !request.url().includes('/api/events')) {
      list.push(`failed: ${request.method()} ${request.url()} ${reason}`);
    }
  });
}
