// Whatever is in the basket, no label is ever broken: every rule is checked for every piece of 400 random baskets.
import { describe, expect, it } from 'vitest';
import { care, hsl } from '../../../shared/logic.ts';
import type { Care, GarmentType, Item, Machine } from '../../../shared/types.ts';
import { clothOf, heatOf, type Wash, washes, weigh } from '../../../shared/washing.ts';
import { MACHINE } from '../../fakes/machine.ts';
import {
  idsOf,
  inBasket,
  machineWithout,
  madeOf,
  several,
  WITH_DRYER,
} from '../../fixtures/laundry.ts';
import { aCareLabel } from '../../fixtures/wardrobe.ts';

const TYPES: GarmentType[] = [
  'tee',
  'shirt',
  'knit',
  'jeans',
  'dress',
  'hoodie',
  'shell',
  'gilet',
  'trousers',
  'leggings',
];
const FIBRES = [
  'cotton',
  'polyester',
  'merino wool',
  'silk',
  'viscose',
  'linen',
  'nylon',
  'goose down',
  'cashmere',
];
/** Weights are rounded. */
const ROUNDING = 0.011;

/** The same numbers on every run, so that a failure can be repeated. */
function randomFrom(seed: number) {
  let last = seed;
  return () => {
    last = (last * 16807) % 2147483647;
    return last / 2147483647;
  };
}
const random = randomFrom(7);
const oneOf = <T>(choices: readonly T[]) => choices[Math.floor(random() * choices.length)];

const aRandomLabel = () =>
  aCareLabel({
    wash: oneOf<Care['wash']>(['machine', 'machine', 'machine', 'wool', 'hand', 'dryclean']),
    temp: oneOf([20, 30, 30, 40, 60]),
    ...(random() < 0.6 && { mild: random() < 0.5 }),
    tumble: oneOf([undefined, false, true, true]),
    heat: oneOf([undefined, 1, 2] as const),
  });
const aRandomPiece = () =>
  inBasket({
    type: oneOf(TYPES),
    hex: `#${Math.floor(random() * 0xffffff)
      .toString(16)
      .padStart(6, '0')}`,
    comp: madeOf(random() < 0.12 ? null : oneOf(FIBRES)),
    total: Math.floor(random() * 9),
    ...(random() < 0.7 && { care: aRandomLabel() }),
  });

interface Laundry {
  items: Item[];
  machine: Machine;
  dryer: boolean;
  sorted: Wash[];
}
function aRandomLaundry(): Laundry {
  const items = several(1 + Math.floor(random() * 24), aRandomPiece);
  const machine =
    random() < 0.3 ? machineWithout(oneOf(['Wool', 'Delicates', 'Easy Care', 'Outdoor'])) : MACHINE;
  const settings = random() < 0.5 ? WITH_DRYER : { dryer: random() < 0.5 };
  return { items, machine, dryer: settings.dryer, sorted: washes(items, machine, settings) };
}
const LAUNDRIES = Array.from({ length: 400 }, aRandomLaundry);
const WASHES = LAUNDRIES.flatMap(laundry => laundry.sorted.map(wash => ({ ...laundry, wash })));
const IN_THE_MACHINE = WASHES.flatMap(({ wash, machine }) =>
  wash.set ? [{ wash, machine, setting: wash.set }] : [],
);
const DRYER_TURNS = WASHES.flatMap(({ wash, dryer }) =>
  wash.tumble.map(turn => ({ ...turn, dryer })),
);

describe('the washes of a basket', () => {
  it('have every piece once', () => {
    for (const { items, sorted } of LAUNDRIES) {
      expect(sorted.flatMap(wash => idsOf(wash.items)).sort()).toEqual(idsOf(items).sort());
    }
  });

  it('each have an id and a name of their own', () => {
    for (const { sorted } of LAUNDRIES) {
      const names = sorted.map(wash => wash.name);
      expect(new Set(sorted.map(wash => wash.id)).size).toBe(sorted.length);
      expect(new Set(names).size, names.join()).toBe(sorted.length);
    }
  });

  it('never have dark and very light things together', () => {
    for (const { wash } of IN_THE_MACHINE) {
      const lightness = wash.items.map(item => hsl(item.hex).l);
      if (Math.min(...lightness) < 0.35) {
        expect(Math.max(...lightness)).toBeLessThanOrEqual(0.72);
      }
    }
  });
});

describe('the setting of the machine', () => {
  it('is only for what may be washed in one', () => {
    for (const { wash } of IN_THE_MACHINE) {
      expect(wash.k).not.toMatch(/hand|clean|wipe/);
    }
  });

  it('is one that the machine has', () => {
    for (const { machine, setting } of IN_THE_MACHINE) {
      expect(setting.programme.temps).toContain(setting.temp);
      if (setting.spin !== undefined) {
        expect(setting.spin).toBeLessThanOrEqual(setting.programme.spin!);
        expect(machine.spins).toContain(setting.spin);
      }
    }
  });

  it('has room for the load', () => {
    for (const { wash, setting } of IN_THE_MACHINE) {
      if (wash.items.length > 1) {
        expect(weigh(wash.items)).toBeLessThanOrEqual(setting.max! + ROUNDING);
      }
    }
  });

  it('keeps to the label of every piece', () => {
    for (const { wash, setting } of IN_THE_MACHINE) {
      for (const { care: label } of wash.items) {
        if (!label) {
          continue;
        }
        expect(['machine', 'wool']).toContain(label.wash);
        expect(setting.temp).toBeLessThanOrEqual(label.temp!);
        if (label.mild) {
          expect(setting.programme.action).not.toBe('normal');
          expect(setting.spin).toBeLessThanOrEqual(800);
        }
        if (label.wash === 'wool') {
          expect(setting.programme.fabrics).toContain('wool');
        }
      }
    }
  });

  it('is no hotter than the usual care of a piece without a label', () => {
    for (const { wash, setting } of IN_THE_MACHINE) {
      for (const item of wash.items.filter(piece => !piece.care)) {
        expect(setting.temp).toBeLessThanOrEqual(care(item).temp ?? 30);
      }
    }
  });

  it('is made for wool and silk when there is any', () => {
    for (const { wash, setting } of IN_THE_MACHINE) {
      const cloths = wash.items.map(clothOf);
      if (cloths.includes('wool')) {
        expect(setting.programme.fabrics).toContain('wool');
      }
      if (cloths.includes('silk')) {
        expect(setting.programme.fabrics).toContain('silk');
        expect(setting.programme.action).toBe('verymild');
      }
    }
  });
});

describe('another way that is offered', () => {
  it('washes and dries in one go only what may have the heat, and little of it', () => {
    for (const { wash } of WASHES) {
      if (wash.both) {
        expect(wash.both.programme.use).toBe('washdry');
        expect(wash.items.every(item => heatOf(item) === 2)).toBe(true);
        expect(wash.kg).toBeLessThanOrEqual(1);
      }
    }
  });

  it('instead of washing by hand is a programme that is made for that', () => {
    for (const { wash } of WASHES) {
      if (wash.also) {
        expect(wash.also.programme.fabrics).toContain('hand');
      }
    }
  });
});

describe('drying', () => {
  it('has one way for every piece that is washed', () => {
    for (const { wash } of WASHES.filter(({ wash: { k } }) => !/clean|wipe/.test(k))) {
      const dried = [...wash.tumble.flatMap(turn => turn.items), ...wash.hang, ...wash.flat];
      expect(idsOf(dried).sort()).toEqual(idsOf(wash.items).sort());
    }
  });

  it('uses the dryer only when there is one, and never too full', () => {
    for (const { dryer, programme, items } of DRYER_TURNS) {
      expect(dryer).toBe(true);
      if (programme && items.length > 1) {
        expect(weigh(items)).toBeLessThanOrEqual(programme.kg! + ROUNDING);
      }
    }
  });

  it('has the heat of its programme', () => {
    for (const { heat, programme } of DRYER_TURNS) {
      if (programme) {
        expect(heat === 1).toBe(programme.action !== 'normal');
      }
    }
  });

  it('is never hotter than the label of any piece allows', () => {
    for (const { heat, items } of DRYER_TURNS) {
      for (const item of items) {
        expect(care(item).tumble).toBe(true);
        expect(['machine', 'wool']).toContain(care(item).wash);
        expect(['wool', 'silk']).not.toContain(clothOf(item));
        if (item.care && item.care.heat !== 2) {
          expect(heat).toBe(1);
        }
      }
    }
  });
});
