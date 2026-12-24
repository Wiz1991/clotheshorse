import { describe, expect, it } from 'vitest';
import { spanOf } from '../../../server/storage/serve.ts';

describe('which part of a file of 100 bytes is meant', () => {
  it.each([
    ['bytes=0-9', { from: 0, to: 9 }],
    ['bytes=90-', { from: 90, to: 99 }],
    ['bytes=-5', { from: 95, to: 99 }],
    ['bytes=50-500', { from: 50, to: 99 }],
    ['bytes=-500', { from: 0, to: 99 }],
  ])('%s is a part of it', (range, span) => {
    expect(spanOf(range, 100)).toEqual(span);
  });

  it.each(['bytes=100-', 'bytes=-0'])('%s is a part that does not exist', range => {
    expect(spanOf(range, 100)).toBeNull();
  });

  it.each([undefined, 'bytes=-', 'bytes=9-3', 'bytes=0-1,5-6', 'pages=1-2'])(
    '%s means all of it',
    range => {
      expect(spanOf(range, 100)).toBeUndefined();
    },
  );
});
