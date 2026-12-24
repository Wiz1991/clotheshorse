// A wash in words: what to select, how to dry, what to do before, and what to iron.
import { describe, expect, it } from 'vitest';
import { dryOf, ironing, settingText, washes } from '../../../shared/washing.ts';
import { MACHINE } from '../../fakes/machine.ts';
import { DARK, idsOf, inBasket, madeOf, WHITE, WITH_DRYER } from '../../fixtures/laundry.ts';
import { aCareLabel } from '../../fixtures/wardrobe.ts';

describe('in words', () => {
  const tee = inBasket({
    hex: WHITE,
    care: aCareLabel({ mild: false, tumble: true, heat: 2 }),
  });
  const stainedShirt = inBasket({
    type: 'shirt',
    hex: WHITE,
    care: aCareLabel({ mild: false, iron: 2 }),
    tags: ['Stain on the collar'],
  });

  it('it is what to select in the order of the machine, then how to dry', () => {
    const [wash] = washes([tee, { ...tee, id: 'second tee' }, stainedShirt], MACHINE, WITH_DRYER);

    expect(settingText(wash)).toBe('Cottons · 40° · 1200 rpm · 2 h 35');
    expect(dryOf(wash)).toEqual(['Then Cupboard Dry · 2 h 30', 'Hang 1']);
    expect(dryOf(wash, true)[0]).toBe('Cupboard Dry · 2 h 30');
  });

  it('a stain comes first', () => {
    const [wash] = washes([tee, stainedShirt], MACHINE, WITH_DRYER);

    expect(wash.tips[0]).toEqual({ text: 'Treat stain', ids: [stainedShirt.id] });
  });

  it('it is the same in general without a machine', () => {
    const [wash] = washes([tee, stainedShirt], null, { dryer: true });

    expect(settingText(wash)).toBe('Cotton cycle · 40° · up to 1200 rpm');
    expect(dryOf(wash)).toEqual(['Then tumble dry', 'Hang 1']);
  });

  it('it is one way to dry for all without a dryer', () => {
    const jumper = inBasket({ type: 'knit', hex: DARK, comp: madeOf('wool') });

    expect(dryOf(washes([tee, stainedShirt])[0])).toEqual(['Hang dry']);
    expect(dryOf(washes([jumper])[0])).toEqual(['Dry flat']);
  });

  it('it says what to iron and how hot, and what not to', () => {
    const neverIroned = { ...stainedShirt, id: 'never', care: aCareLabel({ iron: 0 }) };
    const jeans = inBasket({ type: 'jeans' });

    const groups = ironing([tee, stainedShirt, neverIroned, jeans]);

    expect(groups.map(group => [group.heat, idsOf(group.items)])).toEqual([
      [2, [stainedShirt.id]],
      [0, ['never']],
    ]);
  });
});
