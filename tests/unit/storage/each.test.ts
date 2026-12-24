// Going through a list a few at a time.
import { setTimeout as wait } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';
import { each } from '../../../server/storage/concurrency.ts';

describe('a list with something that fails', () => {
  it('gives the error only when the others have come to an end', async () => {
    const ended: number[] = [];
    const run = each([1, 2, 3], 2, async number => {
      if (number === 1) {
        throw new Error('no');
      }
      await wait(20);
      ended.push(number);
    });

    await expect(run).rejects.toThrow('no');

    expect(ended, 'the third was not started').toEqual([2]);
  });
});
