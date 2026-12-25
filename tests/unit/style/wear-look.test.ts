import { describe, expect, it } from 'vitest';
import { countReady, lookPieceName, wearLook } from '../../../shared/logic.ts';
import type { LookPiece, SavedLook } from '../../../shared/types.ts';
import { aState } from '../../fixtures/state.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

const aPiece = (details: Partial<LookPiece>): LookPiece => ({
  type: 'jeans',
  colour: 'Navy',
  hex: '#26304f',
  pattern: 'plain',
  ...details,
});
const aLook = (...pieces: LookPiece[]): SavedLook => ({
  id: '1',
  style: 'casual',
  about: '',
  pieces,
});
const NAVY = aPiece({ type: 'knit' });
const jumper = anItem({ type: 'knit', name: 'Navy jumper' });
const redJumper = anItem({ type: 'knit', name: 'Red jumper', hex: '#b3302b' });
const whiteTee = anItem({ type: 'tee', name: 'White tee', hex: '#f4f4f2' });
const jeans = anItem({ type: 'jeans', name: 'Blue jeans', hex: '#2f4668' });
const chinos = anItem({ type: 'chinos', name: 'Navy chinos', hex: '#28324f' });
const shoes = anItem({ type: 'sneaker', name: 'White trainers', hex: '#f0f0ee' });
const names = (items: { name: string }[]) => items.map(({ name }) => name).sort();

describe('a look from own clothes', () => {
  it('takes the piece that comes nearest', () => {
    const worn = wearLook(aLook(NAVY), aState({ items: [redJumper, jumper] }));

    expect(worn.matches).toEqual([{ wanted: NAVY, item: jumper }]);
  });

  it('says when another kind stands in for it', () => {
    const wanted = aPiece({ type: 'trousers' });

    const [match] = wearLook(aLook(wanted), aState({ items: [chinos] })).matches;

    expect(match).toEqual({ wanted, item: chinos, isStandIn: true });
  });

  it('leaves a place empty rather than take something far off', () => {
    const shorts = anItem({ type: 'shorts', hex: '#26304f' });

    const state = aState({ items: [redJumper, shorts] });

    expect(wearLook(aLook(NAVY, aPiece({})), state).matches).toEqual([
      { wanted: NAVY },
      { wanted: aPiece({}) },
    ]);
  });

  it('uses no piece twice', () => {
    const [one, other] = [aPiece({ type: 'knit' }), aPiece({ type: 'cardigan' })];

    const { matches } = wearLook(aLook(one, other), aState({ items: [jumper] }));

    expect(matches.map(({ item }) => item)).toEqual([jumper, undefined]);
  });

  it('takes clean clothes only and names the nearer one in the laundry', () => {
    const inBasket = anItem({ type: 'knit', name: 'Navy jumper', status: 'basket' });
    const green = anItem({ type: 'knit', name: 'Green jumper', hex: '#2f4f3c' });

    const { matches, items } = wearLook(aLook(NAVY), aState({ items: [inBasket, green] }));

    expect(matches).toEqual([{ wanted: NAVY, item: green, isStandIn: true, inLaundry: inBasket }]);
    expect(items).not.toContain(inBasket);
  });

  it('never takes home clothes or what is lent out', () => {
    const items = [anItem({ type: 'knit', home: true }), anItem({ type: 'knit', status: 'away' })];

    expect(wearLook(aLook(NAVY), aState({ items })).matches).toEqual([{ wanted: NAVY }]);
  });

  it('adds what the picture does not show', () => {
    const state = aState({ items: [jumper, whiteTee, jeans, shoes] });

    const worn = wearLook(aLook(NAVY), state);

    expect(names(worn.items)).toEqual(names([jumper, whiteTee, jeans, shoes]));
    expect(names(worn.added)).toEqual(names([whiteTee, jeans, shoes]));
  });

  it('adds no layer that the picture goes without', () => {
    const wanted = aPiece({ type: 'tee', hex: '#f4f4f2' });

    const worn = wearLook(aLook(wanted), aState({ items: [jumper, whiteTee, jeans, shoes] }));

    expect(names(worn.items)).toEqual(names([whiteTee, jeans, shoes]));
  });

  it('wears two layers of one kind when the look does', () => {
    const blazer = anItem({ type: 'blazer', hex: '#26304f' });
    const look = aLook(NAVY, aPiece({ type: 'blazer' }));

    const worn = wearLook(look, aState({ items: [jumper, blazer, whiteTee, jeans, shoes] }));

    expect(worn.items).toEqual(expect.arrayContaining([jumper, blazer]));
  });

  it('says nothing about accessories that are not there', () => {
    const look = aLook(NAVY, aPiece({ type: 'belt' }));

    expect(wearLook(look, aState({ items: [jumper] })).matches).toHaveLength(1);
  });

  it('works for an empty wardrobe', () => {
    expect(wearLook(aLook(NAVY), aState())).toEqual({
      items: [],
      matches: [{ wanted: NAVY }],
      added: [],
    });
  });
});

it('counts what of a look can be put on now', () => {
  const look = aLook(NAVY, aPiece({}), aPiece({ type: 'belt' }));

  expect(countReady([look], aState({ items: [jumper] })).get('1')).toEqual({ have: 1, of: 2 });
});

it.each([
  [{ colour: 'Washed black' }, 'Washed black jeans'],
  [{ colour: 'White', type: 'shirt', pattern: 'stripe' }, 'White striped shirt'],
  [{ colour: '', type: 'tee' }, 'T-shirt'],
] as const)('names a piece of a look: %o', (details, name) => {
  expect(lookPieceName(aPiece(details))).toBe(name);
});
