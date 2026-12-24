import { describe, expect, it } from 'vitest';
import { type Compared, chooseFinds } from '../../../server/modules/shop/finds/choose-finds.ts';
import type { Verdict } from '../../../server/modules/shop/finds/finds.schema.ts';
import type { Deal, GarmentType } from '../../../shared/types.ts';
import { aFind } from '../../fixtures/shop.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

const KINDS: GarmentType[] = ['tee', 'jeans', 'boot', 'hoodie', 'coat', 'chinos', 'knit'];
/** Each of another kind and from another shop, unless the test says otherwise. */
let count = 0;
const aCandidate = (details: Partial<Deal> = {}, more: Partial<Compared> = {}): Compared => {
  const type = KINDS[++count % KINDS.length];
  const deal = aFind({ shop: `Shop ${count}`, item: anItem({ type }), ...details });
  return { deal, isUnwanted: false, addresses: [deal.url], ...more };
};
const looking = (verdict: Verdict) => ({ looks: { verdict, reason: '' } });
const titles = (candidates: Compared[]) => chooseFinds(candidates).map(({ deal }) => deal.title);

describe('choosing the finds to show', () => {
  it('shows five at most', () => {
    expect(chooseFinds(KINDS.map(() => aCandidate()))).toHaveLength(5);
  });
  it('shows two of a kind at most', () => {
    const coats = [1, 2, 3].map(() => aCandidate({ item: anItem({ type: 'coat' }) }));

    expect(chooseFinds(coats)).toHaveLength(2);
  });
  it('shows two from one shop at most', () => {
    expect(chooseFinds([1, 2, 3].map(() => aCandidate({ shop: 'Arket' })))).toHaveLength(2);
  });
  it('leaves out what does not look like this wardrobe', () => {
    expect(chooseFinds([aCandidate({}, looking('no'))])).toEqual([]);
  });
  it('puts what looks as if it belongs first', () => {
    const possible = aCandidate({ title: 'Possible' }, looking('possible'));
    const belongs = aCandidate({ title: 'Belongs' }, looking('belongs'));

    expect(titles([possible, belongs])).toEqual(['Belongs', 'Possible']);
  });
  it('puts at most two without a confirmed price at the end', () => {
    const unsure = [1, 2, 3].map(n =>
      aCandidate({ title: `Unsure ${n}`, priceConfirmed: false, verified: false }),
    );

    expect(titles([...unsure, aCandidate({ title: 'Sure' })])).toEqual([
      'Sure',
      'Unsure 1',
      'Unsure 2',
    ]);
  });
  it('shows a kind that was turned down before only when it looks as if it belongs', () => {
    const possible = aCandidate(
      { title: 'Possible' },
      { isUnwanted: true, ...looking('possible') },
    );
    const belongs = aCandidate({ title: 'Belongs' }, { isUnwanted: true, ...looking('belongs') });

    expect(titles([possible, belongs])).toEqual(['Belongs']);
  });
});
