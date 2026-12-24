import { describe, expect, it } from 'vitest';
import type { Item, Settings } from '../../../shared/types.ts';
import { fitNote } from '../../../web/src/lib/fitnote.ts';

const shirt = (more: Partial<Item> = {}) =>
  ({ id: 'a', type: 'shirt', name: 'Shirt', size: 'M', ...more }) as Item;
const wearing = (sizes: Settings['sizes'], body: Settings['body'] = {}) => ({
  items: [],
  settings: { sizes, body } as unknown as Settings,
});

describe('the note about the fit beside a try-on', () => {
  it('names the usual size when the piece has it', () => {
    expect(fitNote(shirt({ size: 'm' }), wearing({ top: 'M' }))).toEqual({
      k: 'ok',
      text: 'm, your usual size',
    });
  });

  it('says what is usually worn when the size is another one', () => {
    expect(fitNote(shirt({ size: 'XL' }), wearing({ top: 'M' })).text).toBe(
      'XL, you usually wear M',
    );
  });

  it('takes the size of the kind before the size of the part of the body', () => {
    expect(fitNote(shirt({ size: 'L' }), wearing({ top: 'M', shirt: 'L' })).k).toBe('ok');
  });

  it('does not guess without a size', () => {
    expect(fitNote(shirt({ size: undefined }), wearing({ top: 'M' })).text).toBe('Fit unknown');
    expect(fitNote(shirt(), wearing({})).text).toBe('M, fit unknown');
  });
});
