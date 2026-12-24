import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../../server/core/store.ts';
import { searchText } from '../../../server/modules/shop/finds/finds.prompt.ts';
import type { SeenStyle } from '../../../server/modules/shop/finds/style-from-pictures.ts';
import { whatToLookFor } from '../../../server/modules/shop/finds/what-to-look-for.ts';
import { sample } from '../../../shared/sample.ts';
import type { Settings } from '../../../shared/types.ts';
import { NOW } from '../../fixtures/wardrobe.ts';

const settings: Settings = {
  ...DEFAULT_SETTINGS,
  name: 'Wilhelmina',
  budget: 120,
  shops: ['Arket', 'COS'],
  dept: 'men',
  body: { height: 183, chest: 97, waist: 75 },
  look: {
    eyes: '#5f83a6',
    skin: '#f3e7db',
    born: 2003,
    note: 'I hate itchy wool',
    rules: [
      { id: 'a', say: 'never', slot: 'bottom', tone: 'white', at: 1 },
      { id: 'b', say: 'love', type: 'knit', at: 1 },
    ],
  },
};
const style: SeenStyle = {
  at: NOW,
  summary: 'Earthy workwear in thick cloth.',
  likes: ['olive and brown'],
  avoids: ['big prints'],
  pieces: [],
};
const items = sample(NOW).items;
const text = (more = {}) =>
  searchText(whatToLookFor(items, settings, { turn: 1, feels: 5 }), { settings, items, ...more });

describe('the text of a search', () => {
  it('names the kind, cut, colour and size of every piece', () => {
    expect(text()).toMatch(/\d\. men's [\w ]*(?:trousers|chinos|jeans), \w+ leg, [\w ]+, size 32/);
  });
  it('says where to deliver, what it may cost, and which shops come first', () => {
    expect(text()).toContain('delivered in United Kingdom, priced in GBP');
    expect(text()).toContain('No more than £120 each.');
    expect(text()).toContain('Look first at: Arket, COS.');
  });
  it('passes on what the person never or always wants', () => {
    expect(text()).toContain('Avoid: white trousers.');
    expect(text()).toContain('Prefers: jumpers.');
  });
  it('says nothing about who asks or what they own', () => {
    expect(text()).not.toMatch(
      /Wilhelmina|183|97|75|2003|5f83a6|f3e7db|skin|eyes|itchy|slim build|Uniqlo|merino crew/i,
    );
  });
  it('keeps the name of an own piece to itself', () => {
    const marked = items.map(item =>
      item.id === 's1' ? { ...item, tags: ['replace'], name: "Wilhelmina's favourite" } : item,
    );

    const search = searchText(whatToLookFor(marked, settings), { settings, items: marked });

    expect(search).not.toContain('favourite');
  });
  it('uses the style seen in the pictures', () => {
    expect(text({ style })).toContain('Taste: Earthy workwear in thick cloth., olive and brown.');
    expect(text({ style })).toContain('Not their style: big prints.');
  });
  it("uses the person's own words instead, once they wrote some", () => {
    const corrected = { ...style, corrected: 'Navy, plain, boxy' };

    expect(text({ style: corrected })).toContain('Taste: Navy, plain, boxy.');
    expect(text({ style: corrected })).not.toMatch(/Earthy|big prints/);
  });
  it('mentions what was turned down more than once', () => {
    const lessons = [{ key: 'style:hoodie', refusal: 'style' as const, words: 'Hoodies' }];

    expect(text({ lessons })).toContain('Turned down before, so rather not: hoodies.');
  });
});
