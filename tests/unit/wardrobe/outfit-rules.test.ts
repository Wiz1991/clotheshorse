// The rules must hold for any wardrobe, not just the sample one. So most tests here use wardrobes put together at random, the same ones on every run.
import { beforeAll, describe, expect, it } from 'vitest';
import {
  type Avail,
  after,
  answer,
  availability,
  DAY,
  gaps,
  HOUR,
  OCCASIONS,
  outfitName,
  pack,
  parseAsk,
  pieces,
  type Scored,
  slot,
  styleOf,
  styling,
  TYPES,
  turnaround,
  upcoming,
  washTasks,
} from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { GarmentType, Item, Occasion } from '../../../shared/types.ts';
import { aState } from '../../fixtures/state.ts';
import { anItem, aTrip } from '../../fixtures/wardrobe.ts';

/** Wednesday 14 October 2026, 8:30. */
const WEDNESDAY_MORNING = new Date(2026, 9, 14, 8, 30).getTime();

const GARMENT_TYPES = Object.keys(TYPES) as GarmentType[];
const COLOURS = [
  '#ffffff',
  '#111111',
  '#1b2547',
  '#7a1f2b',
  '#c9b79a',
  '#4d5a3c',
  '#d9a441',
  '#8fa7c4',
];
const TEXTURES: Item['texture'][] = [
  'jersey',
  'rib',
  'cable',
  'twill',
  'denim',
  'linen',
  'leather',
  'fleece',
];
const PATTERNS: Item['pattern'][] = ['plain', 'plain', 'stripe', 'check'];
const STATUSES: Item['status'][] = ['ready', 'ready', 'ready', 'basket', 'washing', 'away'];
const FIBRES: (Item['comp'] | undefined)[] = [
  [{ fibre: 'Cotton', pct: 100 }],
  [
    { fibre: 'Wool', pct: 80 },
    { fibre: 'Nylon', pct: 20 },
  ],
  undefined,
];

/** Numbers from 0 to 1 that look random and are the same for the same seed. */
function randomFrom(seed: number) {
  let current = seed;
  return () => {
    current = (current * 1664525 + 1013904223) >>> 0;
    return current / 2 ** 32;
  };
}

function randomWardrobe(size: number, seed: number, types = GARMENT_TYPES): Item[] {
  const random = randomFrom(seed);
  const pick = <Choice>(choices: Choice[]) => choices[Math.floor(random() * choices.length)];
  return Array.from({ length: size }, (_, index) =>
    anItem({
      id: `item-${index}`,
      name: `Thing ${index}`,
      type: pick(types),
      hex: pick(COLOURS),
      texture: pick(TEXTURES),
      pattern: pick(PATTERNS),
      // older garments may have no fibre content at all, which the type does not allow for
      comp: pick(FIBRES) as Item['comp'],
      wears: Math.floor(random() * 3),
      total: Math.floor(random() * 40),
      last: WEDNESDAY_MORNING - random() * 200 * DAY,
      status: pick(STATUSES),
      washAt: WEDNESDAY_MORNING - random() * 40 * HOUR,
      home: random() < 0.1,
      sport: random() < 0.1,
      created: WEDNESDAY_MORNING,
    }),
  );
}

const allClean = (items: Item[]) => items.map((item): Item => ({ ...item, status: 'ready' }));
const allForGoingOut = (items: Item[]) =>
  items.map((item): Item => ({ ...item, home: false, sport: false }));

const askFor = (items: Item[], style: Occasion, temp: number, rain = false) =>
  answer(items, { occ: style, now: WEDNESDAY_MORNING, temp, rain });

describe('every outfit suggested from a random wardrobe', () => {
  interface Suggested {
    style: Occasion;
    temp: number;
    scored: Scored;
    availabilityOf: Map<string, Avail>;
  }
  const suggested: Suggested[] = [];

  beforeAll(() => {
    for (let seed = 1; seed <= 12; seed++) {
      const items = randomWardrobe(70, seed);
      const availabilityOf = new Map(
        items.map(item => [item.id, availability(item, WEDNESDAY_MORNING, WEDNESDAY_MORNING)]),
      );
      const isRaining = seed % 2 === 0;
      for (const style of OCCASIONS) {
        for (const temp of [-5, 8, 18, 30]) {
          const { ready } = askFor(items, style, temp, isRaining);
          suggested.push(...ready.map(scored => ({ style, temp, scored, availabilityOf })));
        }
      }
    }
  });

  it('has a top and a bottom, or one full piece instead of both', () => {
    for (const { scored } of suggested) {
      const { full, top, bottom } = scored.o;
      const hasTopAndBottom = !!(top && bottom);

      expect(!!full).not.toBe(hasTopAndBottom);
      if (full) {
        expect(top ?? bottom).toBeUndefined();
      }
    }
  });

  it('has shoes', () => {
    for (const { scored } of suggested) {
      expect(scored.o.shoes).toBeTruthy();
    }
  });

  it('has nothing in it twice', () => {
    for (const { scored } of suggested) {
      expect(new Set(scored.ids).size).toBe(scored.ids.length);
    }
  });

  it('has nothing in it that is dirty, wet or away', () => {
    for (const { scored, availabilityOf } of suggested) {
      for (const id of scored.ids) {
        expect(availabilityOf.get(id)!.k).toBe('yes');
      }
    }
  });

  it('leaves out clothes for at home, nightwear and swimwear', () => {
    for (const { scored } of suggested) {
      for (const piece of pieces(scored.o)) {
        expect(piece.home).toBeFalsy();
        expect(slot(piece)).not.toBe('base');
      }
    }
  });

  it('has no coat from 20 degrees', () => {
    for (const { scored } of suggested.filter(({ temp }) => temp >= 20)) {
      expect(scored.o.outer).toBeUndefined();
    }
  });

  it('can be named', () => {
    for (const { scored } of suggested) {
      expect(outfitName(scored.o).length).toBeGreaterThan(4);
    }
  });

  it('can be given styling tips', () => {
    for (const { scored, style, temp } of suggested) {
      const context = { occ: style, now: WEDNESDAY_MORNING, temp, rain: false };

      expect(() => styling(scored.o, context)).not.toThrow();
    }
  });
});

describe('a wash that is offered', () => {
  // for an outfit that is needed right now there is never time to wash
  it.each([
    { needed: 'now', hours: 0, isOffered: false },
    { needed: 'in two days', hours: 48, isOffered: true },
  ])('names the pieces and can be done in time: outfit needed $needed', ({ hours, isOffered }) => {
    const at = WEDNESDAY_MORNING + hours * HOUR;
    const answers = Array.from({ length: 12 }, (_, index) => randomWardrobe(70, index + 1)).flatMap(
      items =>
        OCCASIONS.flatMap(style =>
          [-5, 8, 18, 30].map(temp =>
            answer(items, { occ: style, now: WEDNESDAY_MORNING, at, temp, rain: false }),
          ),
        ),
    );

    const washes = answers.flatMap(({ wash }) => wash ?? []);

    expect(washes.length > 0).toBe(isOffered);
    for (const wash of washes) {
      expect(wash.by).toBeGreaterThan(WEDNESDAY_MORNING);
      expect(wash.need.length).toBeGreaterThan(0);
    }
  });
});

describe('an unusual wardrobe', () => {
  it.each(['casual', 'smartcasual', 'smart'] as const)(
    'of dresses and heels works as well as one of shirts and jeans: %s',
    style => {
      const types = GARMENT_TYPES.filter(type =>
        ['dress', 'jumpsuit', 'heel', 'boot', 'coat', 'cardigan', 'bag', 'scarf'].includes(type),
      );
      const items = allForGoingOut(allClean(randomWardrobe(24, 5, types)));

      const { ready, missing } = askFor(items, style, 9);

      expect(ready.length).toBeGreaterThan(0);
      expect(missing).toEqual([]);
    },
  );

  it('with nothing in it says what is missing', () => {
    expect(askFor([], 'smartcasual', 10).missing).toEqual(['top', 'bottom', 'shoes']);
  });

  it('with nothing in it has no plans, washes, style or ideas, and does not fail', () => {
    const state = aState({ now: WEDNESDAY_MORNING });

    expect(upcoming(state)).toEqual([]);
    expect(washTasks(state)).toEqual([]);
    expect(styleOf([])).toBeNull();
    expect(gaps(state, []).ideas).toEqual([]);
  });

  it('with one pair of sweatpants misses a bottom for smart', () => {
    const onlySweatpants = allForGoingOut(randomWardrobe(1, 3, ['sweats']));

    expect(askFor(onlySweatpants, 'smart', 10).missing).toContain('bottom');
  });

  it('of four hundred items is answered quickly', () => {
    const items = allClean(randomWardrobe(400, 77));

    const start = performance.now();
    askFor(items, 'smartcasual', 6);

    expect(performance.now() - start).toBeLessThan(900);
  });
});

describe('a wardrobe without shoes', () => {
  const sampleItems = sample(WEDNESDAY_MORNING).items;
  const withoutShoes = sampleItems.filter(item => slot(item) !== 'shoes');

  it('still gets outfits when it is new, and is told that shoes are missing', () => {
    const { ready, missing } = askFor(withoutShoes, 'casual', 16);

    expect(ready.length).toBeGreaterThan(0);
    expect(ready.every(scored => !scored.o.shoes)).toBe(true);
    expect(missing).toContain('shoes');
  });

  it('never leaves them out quietly when there are some that cannot be worn', () => {
    const atTheCobbler: Item = {
      ...sampleItems.find(item => slot(item) === 'shoes')!,
      status: 'repair',
    };

    expect(askFor([...withoutShoes, atTheCobbler], 'casual', 16).ready).toEqual([]);
  });
});

describe('the deadline of a wash', () => {
  /** Every piece of a random wardrobe in the basket, needed after a few hours or days. */
  const deadlines = randomWardrobe(80, 9).flatMap(item =>
    [6, 20, 40, 90, 200].flatMap(hours => {
      const neededAt = WEDNESDAY_MORNING + hours * HOUR;
      const { k: answered, by } = availability(
        { ...item, status: 'basket' },
        neededAt,
        WEDNESDAY_MORNING,
        { dryer: false },
      );
      return answered === 'wash' ? [{ item, neededAt, by: by! }] : [];
    }),
  );

  it('leaves time to wash and dry', () => {
    for (const { item, neededAt, by } of deadlines) {
      expect(neededAt - by).toBeGreaterThanOrEqual(turnaround(item));
    }
  });

  it('is never at night', () => {
    for (const { by } of deadlines) {
      const hour = new Date(by).getHours();

      expect(hour).toBeGreaterThanOrEqual(8);
      expect(hour).toBeLessThan(22);
    }
  });
});

describe.each([
  { days: 1, laundry: false },
  { days: 1, laundry: true },
  { days: 3, laundry: false },
  { days: 3, laundry: true },
  { days: 9, laundry: false },
  { days: 9, laundry: true },
  { days: 23, laundry: false },
  { days: 23, laundry: true },
])('packing for $days days, laundry on the way: $laundry', ({ days, laundry }) => {
  const trip = aTrip({
    place: 'Porto',
    from: WEDNESDAY_MORNING + 5 * DAY,
    days,
    acts: [],
    temp: 17,
    laundry,
  });
  const items = allClean(randomWardrobe(90, 21));
  const packing = pack(aState({ now: WEDNESDAY_MORNING, items, trips: [trip] }), trip);

  it('plans every day', () => {
    expect(packing.days.length).toBe(days);
  });

  it('never wears an item more often than it can take before a wash', () => {
    const WEARS_BEFORE_WASH = { laundry: 1, worn: 4, wardrobe: Infinity };
    const washCycles = laundry && days > 7 ? Math.ceil(days / 7) : 1;
    // nothing else was left on that day, and the list says so
    const isMarkedStale = (day: number, item: Item) =>
      packing.stale.some(stale => stale.d === day && stale.item.id === item.id);

    for (const item of packing.list) {
      const daysWorn = packing.days.filter(
        day => day.outfit?.ids.includes(item.id) && !isMarkedStale(day.d, item),
      );

      expect(daysWorn.length).toBeLessThanOrEqual(WEARS_BEFORE_WASH[after(item)] * washCycles);
    }
  });
});

describe('a time of day in plain words', () => {
  const [SUNDAY, MONDAY, , WEDNESDAY, THURSDAY, FRIDAY, SATURDAY] = [0, 1, 2, 3, 4, 5, 6];

  it.each([
    { words: 'gym tomorrow at 7', weekday: THURSDAY, hour: 7 },
    { words: 'dinner on friday at 9', weekday: FRIDAY, hour: 21 },
    { words: 'client meeting monday 10:30', weekday: MONDAY, hour: 10 },
    { words: 'wedding on saturday', weekday: SATURDAY, hour: 11 },
    { words: 'pub tonight', weekday: WEDNESDAY, hour: 19 },
    { words: 'brunch on sunday at 11', weekday: SUNDAY, hour: 11 },
  ])('follows what it is for: "$words" is at $hour:00', ({ words, weekday, hour }) => {
    const { at } = parseAsk(words, WEDNESDAY_MORNING);

    expect(at).toBeTruthy();
    expect(new Date(at!).getDay()).toBe(weekday);
    expect(new Date(at!).getHours()).toBe(hour);
  });

  it('is left open when nothing was said about it', () => {
    expect(parseAsk('something blue', WEDNESDAY_MORNING)).toMatchObject({ occ: null, at: null });
  });
});
