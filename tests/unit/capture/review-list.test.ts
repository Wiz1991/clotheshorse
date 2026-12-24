// What the list "To review" says about each piece, and which ones "Save all" takes along.
import { describe, expect, it } from 'vitest';
import type { Draft, Item } from '../../../shared/types.ts';
import { describeDoubts } from '../../../web/src/features/add/drafts/draft-doubts.ts';
import { describeSource, listWaiting } from '../../../web/src/features/add/drafts/draft-words.ts';
import {
  findReasonNotToSave,
  isReadyToSave,
  isSaveable,
} from '../../../web/src/features/add/drafts/save-rules.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

const aDraft = (parts: Partial<Draft> = {}): Draft => ({
  id: 'd1',
  from: 'photos',
  state: 'ready',
  item: { type: 'tee', name: 'Navy tee' },
  unsure: [],
  created: 1,
  ...parts,
});
const isReady = (draft: Draft, own: Item[] = []) => isReadyToSave(draft, draft.item, own);
const reasonFor = (draft: Draft, own: Item[] = []) => findReasonNotToSave(draft, draft.item, own);

describe('the order', () => {
  it('is oldest first, without what is still being read', () => {
    const drafts = [
      aDraft({ id: 'new', created: 3 }),
      aDraft({ id: 'reading', created: 2, state: 'working' }),
      aDraft({ id: 'old', created: 1, from: 'mail' }),
    ];

    expect(listWaiting(drafts).map(draft => draft.id)).toEqual(['old', 'new']);
  });
});

describe('where it comes from', () => {
  it('counts the photos', () => {
    const photos = { front: 'a', label: 'b' };

    expect(describeSource(aDraft(), { photos })).toBe('2 photos');
    expect(describeSource(aDraft(), { photos: { front: 'a' } })).toBe('Photo');
  });

  it('names the shop', () => {
    expect(describeSource(aDraft({ from: 'receipt' }), { brand: 'Uniqlo' })).toBe(
      'Receipt, Uniqlo',
    );
  });
});

describe('saving without opening it', () => {
  it('needs a type and a decision between matches', () => {
    const matches = [{ url: 'https://shop.example/1', name: 'Tee' }] as Draft['candidates'];

    expect(isSaveable(aDraft(), { type: 'tee' })).toBe(true);
    expect(isSaveable(aDraft(), {})).toBe(false);
    expect(isSaveable(aDraft({ candidates: matches }), { type: 'tee' })).toBe(false);
  });

  it('takes an order along although its colour is a guess, but not a photo', () => {
    expect(isReady(aDraft({ from: 'mail', unsure: ['colour'] }))).toBe(true);
    expect(isReady(aDraft({ from: 'photos', unsure: ['colour'] }))).toBe(false);
  });

  it.each([
    ['The parcel was returned', 'Returned'],
    ['This order was cancelled', 'Cancelled'],
    ['This is not clothing', 'Not clothing'],
  ])('leaves out an order that says "%s"', (note, reason) => {
    const draft = aDraft({ from: 'mail', notes: [note] });

    expect(reasonFor(draft)).toBe(reason);
    expect(isReady(draft)).toBe(false);
  });

  it('leaves out what is in the wardrobe already', () => {
    const own = [anItem({ type: 'tee', code: '450531' })];
    const draft = aDraft({ item: { type: 'tee', name: 'Navy tee', code: '450531' } });

    expect(reasonFor(draft, own)).toBe('Duplicate');
    expect(isReady(draft, own)).toBe(false);
  });
});

describe('what to check', () => {
  it('names up to two things and no more', () => {
    expect(describeDoubts([])).toBe('');
    expect(describeDoubts(['size', 'comp'])).toBe('Check size, material');
    expect(describeDoubts(['type', 'name', 'size'])).toBe('Check details');
  });
});
