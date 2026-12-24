// The words of a care label decide how the laundry is sorted, washed and dried.
import { describe, expect, it } from 'vitest';
import type { Item } from '../../../shared/types.ts';
import { dryOf, washes } from '../../../shared/washing.ts';
import { MACHINE } from '../../fakes/machine.ts';
import { aCareLabel, anItem } from '../../fixtures/wardrobe.ts';

const inBasket = (details: Partial<Item>) =>
  anItem({ status: 'basket', hex: '#30343c', care: aCareLabel(), ...details });
const idsOf = (items: Item[]) => items.map(item => item.id);
const tipped = (items: Item[], text: string) =>
  washes(items, MACHINE).flatMap(wash => wash.tips.find(tip => tip.text === text)?.ids ?? []);

describe('sorting', () => {
  it('"Wash separately" gets a wash of its own', () => {
    const tee = inBasket({});
    const other = inBasket({});
    const alone = inBasket({ careRules: ['alone'] });
    const sorted = washes([tee, alone, other], MACHINE);
    expect(sorted.map(wash => idsOf(wash.items))).toEqual([[tee.id, other.id], [alone.id]]);
    expect(sorted[1].name).toBe('Wash separately');
  });
  it('"separately or with like colours" may share the drum', () => {
    const tee = inBasket({});
    const careful = inBasket({ careRules: ['alone', 'like-colours'] });
    expect(washes([tee, careful], MACHINE)).toHaveLength(1);
  });
});

describe('what to do before washing', () => {
  it.each([
    ['inside-out', 'Inside out'],
    ['fasten', 'Zips closed'],
    ['wash-bag', 'Mesh bag'],
  ] as const)('%s is said for the garment whose label asks for it', (rule, tip) => {
    const light = { hex: '#8fa3b8' };
    const asks = inBasket({ ...light, careRules: [rule] });
    const plain = inBasket(light);
    expect(tipped([asks, plain], tip)).toEqual([asks.id]);
  });
  it('"no softener" holds for the whole load', () => {
    const [wash] = washes([inBasket({ careRules: ['no-softener'] }), inBasket({})], MACHINE);
    expect(wash.tips.map(tip => tip.text)).toContain('No softener');
  });
});

describe('drying', () => {
  it('"dry flat" keeps a garment out of the dryer that its symbols allow', () => {
    const flat = inBasket({ care: aCareLabel({ tumble: true }), careRules: ['dry-flat'] });
    const [wash] = washes([flat], MACHINE, { dryer: true });
    expect(idsOf(wash.flat)).toEqual([flat.id]);
    expect(wash.tumble).toEqual([]);
  });
  it('says how many of the load want something special', () => {
    const [wash] = washes([inBasket({ careRules: ['shade'] }), inBasket({})], MACHINE);
    expect(dryOf(wash)).toContain('Dry away from sunlight 1');
  });
});
