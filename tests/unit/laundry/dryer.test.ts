// What may go into the dryer, on which programme, and how long it takes.
import { describe, expect, it } from 'vitest';
import { dryHours, HOUR, where } from '../../../shared/logic.ts';
import type { Care, Item, Programme } from '../../../shared/types.ts';
import { dryersFor, drying, dryOf, heatOf, washes } from '../../../shared/washing.ts';
import { DRIES, MACHINE } from '../../fakes/machine.ts';
import { inBasket, madeOf, several, WITH_DRYER } from '../../fixtures/laundry.ts';
import { aCareLabel } from '../../fixtures/wardrobe.ts';

/** A cotton tee whose label says this about the dryer. Without `tumble` the sign is missing. */
const labelled = (label: Partial<Care>, details: Partial<Item> = {}) =>
  inBasket({ care: aCareLabel({ mild: false, tumble: undefined, ...label }), ...details });
const HOT: Partial<Care> = { tumble: true, heat: 2 };

/** Each turn of the dryer with its number of pieces, then what hangs and what lies flat. */
const turnsOf = (items: Item[], settings: Parameters<typeof drying>[1] = WITH_DRYER) => {
  const { tumble, hang, flat } = drying(items, settings);
  return [
    ...tumble.map(turn => `${turn.programme?.name ?? turn.heat} ${turn.items.length}`),
    `hang ${hang.length}`,
    `flat ${flat.length}`,
  ];
};

describe('the sign on the label', () => {
  it.each<[string, Partial<Care>, string[]]>([
    ['crossed out', { tumble: false }, ['hang 1', 'flat 0']],
    ['no dots counted: low', { tumble: true }, ['Low Heat Dry 1', 'hang 0', 'flat 0']],
    ['one dot', { tumble: true, heat: 1 }, ['Low Heat Dry 1', 'hang 0', 'flat 0']],
    ['two dots', { tumble: true, heat: 2 }, ['Cupboard Dry 1', 'hang 0', 'flat 0']],
  ])('is followed: %s', (_, label, turns) => {
    expect(turnsOf([labelled(label)])).toEqual(turns);
  });

  it.each(['hand', 'dryclean', 'wipe'] as const)(
    'does not count for what may not be machine washed: %s',
    wash => {
      expect(heatOf(labelled({ ...HOT, wash }))).toBe(0);
    },
  );
});

describe('without the sign', () => {
  it('plain cotton may have low heat, with a label and without', () => {
    expect(heatOf(labelled({}))).toBe(1);
    expect(heatOf(inBasket())).toBe(1);
  });

  it.each<[string, Item]>([
    ['an unknown fabric', inBasket({ comp: madeOf(null) })],
    ['polyester', labelled({}, { comp: madeOf('polyester') })],
    ['viscose', labelled({}, { comp: madeOf('viscose') })],
    ['linen', labelled({}, { comp: madeOf('linen') })],
    ['silk', labelled({}, { comp: madeOf('silk') })],
    ['jeans', labelled({}, { type: 'jeans' })],
    ['a shirt', labelled({}, { type: 'shirt' })],
    ['a print', labelled({}, { pattern: 'print' })],
    ['sportswear', labelled({}, { sport: true })],
    [
      'something that stretches',
      labelled(
        {},
        {
          comp: [
            { fibre: 'cotton', pct: 90 },
            { fibre: 'elastane', pct: 10 },
          ],
        },
      ),
    ],
    [
      'cotton with wool in it',
      labelled(
        {},
        {
          comp: [
            { fibre: 'cotton', pct: 80 },
            { fibre: 'wool', pct: 20 },
          ],
        },
      ),
    ],
  ])('the dryer is not for %s', (_, item) => {
    expect(heatOf(item)).toBe(0);
  });
});

describe('wool', () => {
  const jumperWith = (tumble: boolean) =>
    inBasket({
      type: 'knit',
      comp: madeOf('merino wool'),
      care: aCareLabel({ wash: 'wool', temp: 30, tumble }),
    });
  const woolFinish: Programme = {
    ...DRIES[2],
    id: 'wool',
    name: 'Wool Finish',
    fabrics: ['wool'],
    action: 'verymild',
  };
  const withWoolFinish = { dryer: true, dries: [...DRIES, woolFinish] };

  it('lies flat, also when nobody knows what the dryer can do', () => {
    expect(turnsOf([jumperWith(true)])).toEqual(['hang 0', 'flat 1']);
    expect(turnsOf([jumperWith(true)], { dryer: true })).toEqual(['hang 0', 'flat 1']);
  });

  it('is dried on a programme that names it, when the label allows it too', () => {
    expect(turnsOf([jumperWith(true)], withWoolFinish)).toEqual([
      'Wool Finish 1',
      'hang 0',
      'flat 0',
    ]);
    expect(turnsOf([jumperWith(false)], withWoolFinish)).toEqual(['hang 0', 'flat 1']);
  });
});

describe('the turns of the dryer', () => {
  const hoodies = (count: number) => several(count, () => labelled(HOT, { type: 'hoodie' }));
  const forLowHeat = labelled({ tumble: true, heat: 1 });

  it('are none without a dryer: everything hangs', () => {
    const items = [labelled(HOT), labelled({ tumble: true })];

    expect(turnsOf(items, { dryer: false })).toEqual(['hang 2', 'flat 0']);
  });

  it('have only a heat when its programmes are not known', () => {
    const hot = labelled(HOT);

    expect(turnsOf([hot, labelled({ tumble: true })], { dryer: true })).toEqual([
      '1 2',
      'hang 0',
      'flat 0',
    ]);
    expect(turnsOf([hot], { dryer: true })).toEqual(['2 1', 'hang 0', 'flat 0']);
  });

  it('are one on low heat when that is safe for all and it fits', () => {
    expect(turnsOf([...hoodies(3), forLowHeat])).toEqual(['Low Heat Dry 4', 'hang 0', 'flat 0']);
  });

  it('are two when it does not fit', () => {
    expect(turnsOf([...hoodies(4), forLowHeat])).toEqual([
      'Cupboard Dry 4',
      'Low Heat Dry 1',
      'hang 0',
      'flat 0',
    ]);
  });

  it('are as many as it takes, because less fits than in the drum', () => {
    const sorted = washes(hoodies(11), MACHINE, WITH_DRYER);

    expect(sorted).toHaveLength(1);
    expect(sorted[0].tumble.map(turn => turn.items.length)).toEqual([7, 4]);
    expect(dryOf(sorted[0])).toEqual(['Then Cupboard Dry · 2 × 2 h 30']);
  });
});

describe('the programme of the dryer', () => {
  const firstFor = (item: Item, settings: Parameters<typeof dryersFor>[1] = WITH_DRYER) =>
    dryersFor([item], settings)[0].name;

  it('leaves shirts damp for the iron, unless they are never ironed', () => {
    const shirtWith = (iron: Care['iron']) => labelled({ ...HOT, iron }, { type: 'shirt' });

    expect(firstFor(shirtWith(2))).toBe('Iron Dry');
    expect(firstFor(shirtWith(0))).toBe('Cupboard Dry');
  });

  it('is an unsure one only as the last choice', () => {
    const dries = DRIES.map(
      (programme): Programme =>
        programme.name === 'Cupboard Dry'
          ? { ...programme, unsure: ['level', 'kg', 'fabrics', 'name'] }
          : programme,
    );

    expect(firstFor(labelled(HOT), { dryer: true, dries })).toBe('Low Heat Dry');
  });
});

describe('the time until it is dry', () => {
  const washedSince = (label: Partial<Care>) =>
    labelled(label, { status: 'washing', washAt: 0, washMin: 60 });
  const tee = washedSince(HOT);

  it('is that of the dryer', () => {
    expect(dryHours(tee, WITH_DRYER)).toBe(3);
    expect(dryHours(tee, { dryer: true })).toBe(2);
  });

  it('is longer on the line', () => {
    expect(dryHours(tee, { dryer: false })).toBe(12);
    expect(dryHours(washedSince({ tumble: false }), WITH_DRYER)).toBe(12);
  });

  it('starts when the machine is done', () => {
    expect(where(tee, 2 * HOUR, WITH_DRYER)).toEqual({
      k: 'drying',
      until: 4 * HOUR,
      ready: 4 * HOUR,
    });
  });
});

describe('washing and drying in one go', () => {
  const vest = () => labelled(HOT);

  it('is offered beside the normal wash when all of it may have the heat', () => {
    const [wash] = washes([vest(), vest()], MACHINE, WITH_DRYER);

    expect(wash.set!.programme.use).toBe('wash');
    expect(wash.both!.programme.name).toBe('Wash and Dry 60');
  });

  it.each([
    ['one piece needs low heat', [vest(), labelled({ tumble: true })], WITH_DRYER],
    ['one piece may not go in', [vest(), labelled({ tumble: false })], WITH_DRYER],
    ['there is no dryer', [vest()], { dryer: false }],
  ])('is not when %s', (_, items, settings) => {
    const [wash] = washes(items, MACHINE, settings);

    expect(wash.both).toBeUndefined();
  });
});
