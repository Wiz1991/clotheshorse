// A real picture comes before one that is made by AI.
import { describe, expect, it } from 'vitest';
import { isSameColour } from '../../../server/modules/capture/shade.ts';
import { needsDrawing } from '../../../server/modules/capture/which-picture.ts';

describe('making a picture of a new garment', () => {
  it.each([
    ['a shop picture of it alone', { front: 'f', shop: 's' }],
    ['only the shop to cut it from', { shop: 's', worn: 'done' as const, cut: 'c' }],
    ['a made one already', { front: 'f', flat: 'a' }],
    ['no photo to work from', {}],
  ])('is not needed with %s', (_, photos) => {
    expect(needsDrawing(photos)).toBe(false);
  });
  it.each([
    ['there is only a cut-out from the photo', { front: 'f', cut: 'c' }],
    ['the photo itself was thrown away', { cut: 'c' }],
    ['the shop only shows it on somebody', { front: 'f', shop: 's', worn: 'done' as const }],
  ])('is needed when %s', (_, photos) => {
    expect(needsDrawing(photos)).toBe(true);
  });
});

describe('the colour a shop shows', () => {
  it.each([
    ['Olive', 'Olive night', true],
    ['Fjord mist', 'Fjord mist', true],
    ['Olive', 'Black', false],
    ['Olive', 'Fjord mist', null],
  ])('%s and %s', (wanted, shown, same) => {
    expect(isSameColour(wanted, shown)).toBe(same);
  });
});
