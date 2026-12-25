// Which picture stands for a garment.
import { describe, expect, it } from 'vitest';
import type { ItemPhotos } from '../../../shared/types.ts';
import { listViews } from '../../../web/src/features/garment/garment-views.ts';
import { findShownPhoto } from '../../../web/src/lib/garment.ts';

describe('the picture of a garment', () => {
  it.each<[string, ItemPhotos, string]>([
    ['the product picture', { flat: 'flat', cut: 'cut', front: 'front' }, 'flat'],
    ['the shop picture before a photo', { shop: 'shop', cut: 'cut', front: 'front' }, 'shop'],
    ['the plain photo, not its cut-out', { cut: 'cut', front: 'front' }, 'front'],
    [
      'the plain photo, also when the cut-out was chosen once',
      { cut: 'cut', front: 'front', shown: 'cut' },
      'front',
    ],
    ['the only side that was photographed', { cut: 'cut', back: 'back' }, 'back'],
    [
      'the photo, when the shop only shows it on somebody',
      { shop: 'shop', worn: 'done', front: 'front' },
      'front',
    ],
    ['what the person chose', { flat: 'flat', front: 'front', shown: 'front' }, 'front'],
  ])('is %s', (_, photos, expected) => {
    expect(findShownPhoto({ photos })?.id).toBe(expected);
  });

  it('is the drawing when there is nothing but a cut-out', () => {
    expect(findShownPhoto({ photos: { cut: 'cut' } })).toBeNull();
  });

  it('never has the cut-out beside it', () => {
    const views = listViews({ photos: { cut: 'cut', front: 'front' } });

    expect(views.map(({ kind }) => kind)).toEqual(['front']);
  });
});
