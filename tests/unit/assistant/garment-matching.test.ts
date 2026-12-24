// Which garment "the Google shirt" is, from the labels and from the names the person gave.
import { describe, expect, it } from 'vitest';
import { find } from '../../../shared/find.ts';
import { LABELLED_GARMENTS } from '../../fixtures/labelled-garments.ts';

const idsFor = (words: string) => find(words, LABELLED_GARMENTS).hits.map(hit => hit.item.id);

describe('a garment that is clearly meant', () => {
  it.each([
    ['the Google shirt', 'google-tee'],
    ['the shirt that says Google', 'google-tee'],
    ['remember the shirt which says the Google shirt', 'google-tee'],
    ['my company merch', 'google-tee'],
    ['the Nirvana one', 'band-tee'],
    ['the shirt with the smiley', 'band-tee'],
    ['my concert shirt', 'band-tee'],
    ['the Berlin hoodie', 'berlin-hoodie'],
    ['my puffer', 'puffer'],
    ['the blue shirt', 'oxford'],
    ['the plain white tee', 'plain-tee'],
  ])('%s', (words, expected) => {
    const found = find(words, LABELLED_GARMENTS);

    expect(found.hits[0].item.id).toBe(expected);
    expect(found.sure).toBe(true);
  });

  it('prefers a real shirt over a tee when both carry the brand', () => {
    expect(idsFor('my Uniqlo shirt')[0]).toBe('oxford');
  });
});

describe('a garment that has to be asked about', () => {
  it('shows both white tees', () => {
    const found = find('the white tee', LABELLED_GARMENTS);

    expect(found.sure).toBe(false);
    expect(found.hits.map(hit => hit.item.id).sort()).toEqual(['google-tee', 'plain-tee']);
  });

  it('is never sure about a logo nobody owns', () => {
    const found = find('the Adidas shirt', LABELLED_GARMENTS);

    expect(found.sure).toBe(false);
    expect(found.missed).toEqual(['adidas']);
  });

  it('does not take a hoodie for the Google hoodie because it is a hoodie', () => {
    expect(find('the Google hoodie', LABELLED_GARMENTS).sure).toBe(false);
  });
});

it('ignores a given name that is only a kind of garment', () => {
  const garments = LABELLED_GARMENTS.map(garment =>
    garment.id === 'plain-tee' ? { ...garment, calls: ['my shirt'] } : garment,
  );

  expect(find('the blue shirt', garments).hits[0].item.id).toBe('oxford');
});
