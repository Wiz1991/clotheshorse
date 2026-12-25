// The test function every scenario uses: a fresh Dresser, a browser signed in to it, and a check at the end that nothing went wrong quietly.
import { test as base, expect } from '@playwright/test';
import { type Problems, recordProblems } from './browser-problems.ts';
import { signInBrowser } from './devices.ts';
import { Dresser } from './dresser.ts';
import { waitForTurn } from './heavy-work.ts';

export { expect };

interface Options {
  /** what is in the wardrobe at the start; 'new' was never opened */
  begin: 'new' | 'empty' | 'sample';
  keys: boolean;
  env: Record<string, string>;
  /** more for docker run */
  args: string[];
  /** takes seconds of every processor, so only two of these run at a time */
  heavy: boolean;
}
interface Fixtures {
  turn: void;
  dresser: Dresser;
  problems: Problems;
}

/** Twenty minutes: the turns before it can all be long. */
const LONGEST_WAIT_FOR_A_TURN = 1_200_000;

export const test = base.extend<Options & Fixtures>({
  begin: ['sample', { option: true }],
  keys: [false, { option: true }],
  env: [{}, { option: true }],
  args: [[], { option: true }],
  heavy: [false, { option: true }],

  turn: [
    async ({ heavy }, use) => {
      const endTurn = heavy ? await waitForTurn() : null;
      try {
        await use();
      } finally {
        endTurn?.();
      }
    },
    { timeout: LONGEST_WAIT_FOR_A_TURN },
  ],

  // `turn` is here only so that it is waited for before the container starts
  dresser: async ({ begin, keys, env, args, turn: _turn }, use, testInfo) => {
    const dresser = new Dresser({ keys, env, args });
    try {
      await dresser.start();
      if (begin !== 'new') {
        await dresser.signInAsOwner();
      }
      if (begin === 'sample') {
        await dresser.call('POST', '/api/sample');
      }

      await use(dresser);

      if (testInfo.status !== testInfo.expectedStatus) {
        const log = await dresser.logs();
        await testInfo.attach('server log', { body: log, contentType: 'text/plain' });
      }
    } finally {
      await dresser.remove();
    }
  },

  baseURL: async ({ dresser }, use) => use(dresser.url),

  context: async ({ context, dresser }, use) => {
    if (dresser.cookie) {
      await signInBrowser(context, dresser);
    }
    await use(context);
  },

  problems: [
    async ({ page }, use) => {
      const list: string[] = [];
      const allowed: RegExp[] = [];
      recordProblems(page, list);

      await use({
        list,
        allow: (...patterns) => {
          allowed.push(...patterns);
        },
      });

      const unexpected = list.filter(problem => !allowed.some(pattern => pattern.test(problem)));
      expect(unexpected, 'errors in the browser').toEqual([]);
    },
    { auto: true },
  ],
});
