// When the last clean T-shirt is about to go.
import { describe, expect, it } from 'vitest';
import { runningOut } from '../../../shared/logic.ts';
import type { Item, State } from '../../../shared/types.ts';
import { aState } from '../../fixtures/state.ts';
import { anItem, aTrip, NOW } from '../../fixtures/wardrobe.ts';

const tees = (count: number, details: Partial<Item>) =>
  Array.from({ length: count }, (_, index) =>
    anItem({ id: `${details.status}-${index}`, type: 'tee', ...details }),
  );
const clean = (count: number, details: Partial<Item> = {}) =>
  tees(count, { status: 'ready', ...details });
const dirty = (count: number, details: Partial<Item> = {}) =>
  tees(count, { status: 'basket', ...details });
const found = (items: Item[], more: Partial<State> = {}) =>
  runningOut(aState({ items, ...more })).map(({ id, left, many }) => [id, left, many]);

describe('running out', () => {
  it.each<[string, Item[], unknown[]]>([
    ['one left', [...clean(1), ...dirty(3)], [['tops', 1, 'T-shirts']]],
    ['none left', dirty(3), [['tops', 0, 'T-shirts']]],
    ['two left', [...clean(2), ...dirty(3)], []],
    ['few owned', [...clean(1), ...dirty(1)], []],
    ['more on the way', [...tees(2, { status: 'washing', washAt: NOW }), ...dirty(3)], []],
    [
      'home has its own',
      [...clean(3), ...dirty(3, { home: true })],
      [['hometops', 0, 'home tops']],
    ],
    ['sports clothes', dirty(3, { sport: true }), []],
    ['lent ones do not count', [...tees(2, { status: 'away' }), ...dirty(1)], []],
  ])('%s', (_, items, expected) => {
    expect(found(items)).toEqual(expected);
  });

  it('what is on now is not left', () => {
    const items = [...clean(1), ...dirty(3)];
    const day = [{ id: 'now', at: NOW, occ: 'casual' as const, ids: [items[0].id], did: {} }];

    expect(found(items, { day })).toEqual([['tops', 0, 'T-shirts']]);
  });

  it('says nothing on a trip', () => {
    const trips = [{ ...aTrip(), state: 'away' as const }];

    expect(found(dirty(4), { trips })).toEqual([]);
  });

  it('gives a day more to wash while one is left', () => {
    const byOf = (items: Item[]) => runningOut(aState({ items }))[0].by;

    expect(new Date(byOf([...clean(1), ...dirty(3)])).getDate()).toBeGreaterThanOrEqual(23);
    expect(byOf(dirty(3))).toBeGreaterThan(NOW);
  });
});
