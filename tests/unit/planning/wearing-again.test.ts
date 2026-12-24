// Wearing things again on a trip: what lasts, what sweat does, washing on the way, and outfits a model or a person chose.
import { describe, expect, it } from 'vitest';
import {
  basicText,
  DAY,
  mend,
  type Packing,
  pack,
  pieces,
  skyKey,
  slot,
  sweatOn,
  tripWashes,
} from '../../../shared/logic.ts';
import type { GarmentType, Item, Slot, Trip } from '../../../shared/types.ts';
import { aState } from '../../fixtures/state.ts';
import { aCareLabel, anItem, aTrip, NOW } from '../../fixtures/wardrobe.ts';

/** Clothes here are called by their id, and are all of one grey, so that only the kind of garment decides. */
const aPiece = (id: string, type: GarmentType, details: Partial<Item> = {}): Item =>
  anItem({
    id,
    type,
    name: id,
    hex: '#555555',
    care: aCareLabel({ tumble: true }),
    total: 5,
    ...details,
  });

const someTees = (count: number) =>
  Array.from({ length: count }, (_, index) => aPiece(`tee${index + 1}`, 'tee'));
const merinoTee = aPiece('merino', 'tee', { comp: [{ fibre: 'Merino wool', pct: 100 }] });
const jeans = aPiece('jeans', 'jeans');
const jeansWashedEveryTime = aPiece('jeans', 'jeans', { after: 'laundry' });
const chinos = aPiece('chinos', 'chinos');
const trainers = aPiece('trainers', 'sneaker');
/** Two pairs of trousers, two pairs of shoes, a jumper and a coat. */
const everythingButTops = [
  jeans,
  chinos,
  aPiece('jumper', 'knit'),
  aPiece('coat', 'coat'),
  trainers,
  aPiece('boots', 'boot'),
];

const fourDaysInLisbon = (details: Partial<Trip> = {}): Trip =>
  aTrip({
    from: new Date(2027, 0, 3, 8).getTime(),
    days: 4,
    acts: [],
    temp: 14,
    rain: false,
    state: 'planned',
    ...details,
  });

const packFrom = (items: Item[], trip: Trip) => pack(aState({ items }), trip);
const mendFrom = (items: Item[], trip: Trip) => mend(aState({ items }), trip);

const pieceWorn = (packing: Packing, day: number, part: Slot) =>
  pieces(packing.days[day].outfit!.o).find(piece => slot(piece) === part)?.id;
const timesWorn = (packing: Packing, id: string) => packing.worn[id] ?? 0;
const inList = (packing: Packing, part: Slot) => packing.list.filter(piece => slot(piece) === part);
/** The days on which a piece is worn although it should be washed first. */
const staleDays = (packing: Packing, id: string) =>
  packing.stale.filter(stale => stale.item.id === id).map(stale => stale.d);

const itemCalled = (id: string) => expect.objectContaining({ id });

describe('what lasts how long', () => {
  it('takes a clean top for every day', () => {
    const packing = packFrom([...someTees(6), ...everythingButTops], fourDaysInLisbon());

    const tops = packing.days.map((_, day) => pieceWorn(packing, day, 'top'));
    expect(new Set(tops).size).toBe(4);
    expect(packing.stale).toEqual([]);
  });

  it('wears trousers and shoes again', () => {
    const packing = packFrom([...someTees(6), ...everythingButTops], fourDaysInLisbon());

    const mostWorn = (...ids: string[]) => Math.max(...ids.map(id => timesWorn(packing, id)));
    expect(mostWorn('jeans', 'chinos')).toBeGreaterThan(1);
    expect(mostWorn('trainers', 'boots')).toBeGreaterThan(1);
  });

  it.each([
    { name: 'a cotton tee one day', tee: aPiece('cotton', 'tee'), days: 2, stale: [1] },
    { name: 'a merino tee three days', tee: merinoTee, days: 3, stale: [] },
    { name: 'a merino tee no fourth day', tee: merinoTee, days: 4, stale: [3] },
  ])('without sweat, wears $name', ({ tee, days, stale }) => {
    const sweat = Object.fromEntries(Array.from({ length: days }, (_, day) => [day, 0 as const]));

    const packing = packFrom(
      [tee, ...everythingButTops],
      fourDaysInLisbon({ days, how: { sweat } }),
    );

    expect(packing.stale.map(({ d }) => d)).toEqual(stale);
  });

  it('wears a sports top two days and sports trousers longer', () => {
    const sportswear = [
      aPiece('sports tee', 'tee', { sport: true }),
      aPiece('track pants', 'sweats', { sport: true }),
      aPiece('running shoes', 'sneaker', { sport: true }),
    ];
    const trip = fourDaysInLisbon({
      days: 3,
      acts: ['sporty', 'sporty', 'sporty'],
      how: { sweat: { 0: 0, 1: 0, 2: 0 } },
    });

    const packing = packFrom(sportswear, trip);

    expect(staleDays(packing, 'sports tee')).toEqual([2]);
    expect(staleDays(packing, 'track pants')).toEqual([]);
  });

  it('washes after every wear on a trip too what the person washes after every wear', () => {
    const packing = packFrom(
      [...someTees(3), jeansWashedEveryTime, trainers],
      fourDaysInLisbon({ days: 2 }),
    );

    expect(packing.stale).toEqual([{ d: 1, item: itemCalled('jeans') }]);
  });
});

describe('whether somebody sweats', () => {
  it('is assumed for sport and not for other days', () => {
    expect(sweatOn(fourDaysInLisbon({ acts: ['sporty'] }), 0)).toBe(1);
    expect(sweatOn(fourDaysInLisbon(), 1)).toBe(0);
  });

  it('is what the person says, when they say so', () => {
    const easySport = fourDaysInLisbon({ acts: ['sporty'], how: { sweat: { 0: 0 } } });

    expect(sweatOn(easySport, 0)).toBe(0);
  });
});

describe('after some sweat', () => {
  const clothes = [merinoTee, ...someTees(1), jeans, trainers];
  const merinoOnBothDays = {
    0: ['merino', 'jeans', 'trainers'],
    1: ['merino', 'jeans', 'trainers'],
  };

  it('a merino tee still does an ordinary day', () => {
    const trip = fourDaysInLisbon({
      days: 2,
      swaps: merinoOnBothDays,
      how: { sweat: { 0: 1 } },
    });

    expect(mendFrom(clothes, trip).fixes).toEqual([]);
  });

  it('a merino tee does not do a second sweaty day, and the trousers do', () => {
    const trip = fourDaysInLisbon({
      days: 2,
      swaps: merinoOnBothDays,
      how: { sweat: { 0: 1, 1: 1 } },
    });

    const { fixes, swaps } = mendFrom(clothes, trip);

    expect(fixes).toEqual([
      { d: 1, why: 'worn', item: itemCalled('merino'), to: itemCalled('tee1') },
    ]);
    expect(swaps[1]).toContain('jeans');
  });
});

describe('after a lot of sweat', () => {
  it('trousers and jumpers are used up as well, shoes and coats never', () => {
    const outfitWith = (tee: string) => [tee, 'jeans', 'jumper', 'coat', 'trainers'];
    const trip = fourDaysInLisbon({
      days: 2,
      temp: 6,
      swaps: { 0: outfitWith('tee1'), 1: outfitWith('tee2') },
      how: { sweat: { 0: 2 } },
    });

    const { fixes, swaps } = mendFrom([...someTees(3), ...everythingButTops], trip);

    expect(fixes.map(fix => fix.item?.id).sort()).toEqual(['jeans', 'jumper']);
    expect(fixes.every(fix => fix.why === 'worn')).toBe(true);
    expect(swaps[1]).toEqual(expect.arrayContaining(['chinos', 'coat', 'trainers', 'tee2']));
    expect(swaps[1]).not.toContain('jumper');
  });
});

describe('the evenings on which clothes are washed on the way', () => {
  it('are the ones the person chose', () => {
    expect(tripWashes(fourDaysInLisbon({ how: { wash: [1] } }))).toEqual([1]);
  });

  it('are never the last one or later, which would not help', () => {
    expect(tripWashes(fourDaysInLisbon({ how: { wash: [3, 9] } }))).toEqual([]);
  });

  it('are once a week on a long trip with a laundry', () => {
    expect(tripWashes(fourDaysInLisbon({ days: 15, laundry: true }))).toEqual([6, 13]);
    expect(tripWashes(fourDaysInLisbon({ days: 7, laundry: true }))).toEqual([]);
  });
});

describe('washing on the way', () => {
  it('makes a T-shirt clean by the morning, while jeans are still wet', () => {
    const cords = aPiece('cords', 'trousers', { f: 2.8, after: 'laundry' });
    const outfitWith = (tee: string, trousers: string) => [tee, trousers, 'trainers'];
    const trip = fourDaysInLisbon({
      how: { wash: [1] },
      swaps: {
        0: outfitWith('tee1', 'jeans'),
        1: outfitWith('tee2', 'cords'),
        2: outfitWith('tee1', 'jeans'),
        3: outfitWith('tee2', 'jeans'),
      },
    });

    const { fixes } = mendFrom(
      [...someTees(2), jeansWashedEveryTime, chinos, cords, trainers],
      trip,
    );

    expect(fixes).toEqual([
      { d: 2, why: 'wet', item: itemCalled('jeans'), to: itemCalled('chinos') },
    ]);
  });

  it('never leaves somebody without trousers because the only pair is on the line', () => {
    const packing = packFrom(
      [...someTees(2), jeansWashedEveryTime, trainers],
      fourDaysInLisbon({ days: 3, how: { wash: [1] } }),
    );

    expect(packing.days[2].outfit!.ids).toContain('jeans');
    expect(packing.stale).toEqual([
      { d: 1, item: itemCalled('jeans') },
      { d: 2, item: itemCalled('jeans') },
    ]);
  });

  it('makes four tops enough for eight days', () => {
    const packing = packFrom(
      [...someTees(4), ...everythingButTops],
      fourDaysInLisbon({ days: 8, how: { wash: [3] } }),
    );

    expect(packing.stale).toEqual([]);
    expect(inList(packing, 'top')).toHaveLength(4);
  });
});

describe('underwear and socks', () => {
  const basicsFor = (trip: Partial<Trip>) =>
    packFrom([...someTees(9), ...everythingButTops], fourDaysInLisbon(trip)).basics;
  const underwearFor = (trip: Partial<Trip>) => basicText(basicsFor(trip)[0]);
  const swimwearFor = (trip: Partial<Trip>) =>
    basicsFor(trip).find(basic => basic.what === 'Swimwear')?.n;

  it.each<{ name: string; trip: Partial<Trip>; text: string }>([
    { name: 'five days', trip: { days: 5 }, text: '5 underwear, 5 pairs of socks' },
    { name: 'one day', trip: { days: 1 }, text: '1 underwear, 1 pair of socks' },
    {
      name: 'twelve days, one of them sweaty',
      trip: { days: 12, how: { sweat: { 1: 2 } } },
      text: '12 underwear, 12 pairs of socks',
    },
  ])('are one line, one of each for every day: $name', ({ trip, text }) => {
    expect(underwearFor(trip)).toBe(text);
  });

  it('are enough until a wash on the way and one day more', () => {
    expect(underwearFor({ days: 8, how: { wash: [3] } })).toBe('5 underwear, 5 pairs of socks');
  });

  it.each<{ name: string; trip: Partial<Trip> }>([
    { name: 'a late wash', trip: { days: 20, how: { wash: [13] } } },
    { name: 'a wash every week', trip: { days: 15, laundry: true } },
  ])('are eight at most with $name', ({ trip }) => {
    expect(underwearFor(trip)).toBe('8 underwear, 8 pairs of socks');
  });

  it('are for every day when the wash is too late to help', () => {
    expect(underwearFor({ days: 6, how: { wash: [5] } })).toBe('6 underwear, 6 pairs of socks');
  });

  it('come with swimwear only for the beach', () => {
    expect(swimwearFor({ how: { what: { 1: 'Beach' } } })).toBe(1);
    expect(swimwearFor({})).toBeUndefined();
  });
});

describe('outfits somebody chose', () => {
  const lentTee = aPiece('lent', 'tee', { status: 'away' });
  const clothes = [...someTees(4), ...everythingButTops, lentTee];
  const outfitWith = (tee: string, ...more: string[]) => [tee, 'jeans', 'trainers', ...more];

  it('stay as they are when they are fine', () => {
    const chosen = [
      outfitWith('tee1', 'jumper'),
      outfitWith('tee2', 'jumper'),
      outfitWith('tee3'),
      outfitWith('tee4'),
    ];

    const { fixes, swaps } = mendFrom(clothes, fourDaysInLisbon({ swaps: { ...chosen } }));

    expect(fixes).toEqual([]);
    chosen.forEach((outfit, day) => {
      expect(swaps[day].toSorted()).toEqual(outfit.toSorted());
    });
  });

  describe('with a worn shirt, a lent one, and boots that were to stay at home', () => {
    const trip = fourDaysInLisbon({
      days: 3,
      swaps: { 0: outfitWith('tee1'), 1: outfitWith('tee1'), 2: ['lent', 'jeans', 'boots'] },
      how: { not: ['boot'] },
    });
    const { fixes, k: packing } = mendFrom(clothes, trip);

    it('get something else for these', () => {
      expect(fixes.map(fix => [fix.d, fix.item?.id, fix.why])).toEqual([
        [1, 'tee1', 'worn'],
        [2, 'lent', 'away'],
        [2, 'boots', 'left'],
      ]);
      expect(fixes.every(fix => fix.to)).toBe(true);
    });

    it('have another top each day and no boots', () => {
      const tops = [0, 1, 2].map(day => pieceWorn(packing, day, 'top'));

      expect(new Set(tops).size).toBe(3);
      expect(packing.list.map(item => item.id)).not.toContain('boots');
    });

    it('keep everything else', () => {
      expect(packing.days.every(day => day.outfit!.ids.includes('jeans'))).toBe(true);
    });
  });

  it('get what was forgotten', () => {
    const onlyATee = fourDaysInLisbon({ days: 1, temp: 4, swaps: { 0: ['tee1'] } });

    const { fixes, k: packing } = mendFrom(clothes, onlyATee);

    expect(fixes.map(fix => fix.why)).toEqual(['bare', 'bare', 'bare']);
    expect(packing.days[0].outfit!.o).toMatchObject({
      top: { id: 'tee1' },
      bottom: {},
      shoes: {},
      outer: { id: 'coat' },
    });
  });

  it('say so when there is nothing else, instead of going without', () => {
    const trip = fourDaysInLisbon({
      days: 2,
      swaps: { 0: outfitWith('tee1'), 1: outfitWith('tee1') },
    });

    const { fixes, k: packing, swaps } = mendFrom([...someTees(1), ...everythingButTops], trip);

    expect(fixes).toEqual([]);
    expect(packing.stale).toEqual([{ d: 1, item: itemCalled('tee1') }]);
    expect(swaps[1]).toContain('tee1');
  });

  it('are not touched by the packing list itself: the person may wear a shirt twice', () => {
    const trip = fourDaysInLisbon({
      days: 2,
      swaps: { 0: outfitWith('tee1'), 1: outfitWith('tee1') },
    });

    const packing = packFrom(clothes, trip);

    expect(timesWorn(packing, 'tee1')).toBe(2);
    expect(packing.stale).toHaveLength(1);
  });
});

describe('hand luggage', () => {
  const clothes = [
    ...someTees(6),
    ...everythingButTops,
    aPiece('hoodie', 'hoodie'),
    aPiece('cardigan', 'cardigan'),
    aPiece('cords', 'trousers', { f: 2.8 }),
    aPiece('loafers', 'loafer', { f: 2.8 }),
  ];
  const handLuggage = packFrom(clothes, fourDaysInLisbon({ days: 6, how: { bag: 'hand' } }));

  it('takes no more bulky things than a suitcase', () => {
    const suitcase = packFrom(clothes, fourDaysInLisbon({ days: 6, how: {} }));

    const countBulky = (packing: Packing) =>
      packing.list.filter(item => slot(item) !== 'top').length;
    expect(countBulky(handLuggage)).toBeLessThanOrEqual(countBulky(suitcase));
  });

  it('takes one pair of shoes', () => {
    expect(inList(handLuggage, 'shoes')).toHaveLength(1);
  });
});

describe('the forecast day by day', () => {
  const clothes = [...someTees(4), ...everythingButTops];
  const trip = fourDaysInLisbon({ days: 2, lat: 38.7, lon: -9.1, temp: 23 });
  const sky = {
    key: skyKey(trip),
    at: NOW,
    days: [
      { temp: 24, min: 18, max: 27, rain: false },
      { temp: 3, min: 0, max: 5, rain: false },
    ],
  };

  it('puts a coat on the cold day only', () => {
    const packing = packFrom(clothes, { ...trip, how: { sky } });

    expect(pieceWorn(packing, 0, 'outer')).toBeUndefined();
    expect(pieceWorn(packing, 1, 'outer')).toBe('coat');
  });

  it('no longer counts once the trip has moved to other dates', () => {
    const packing = packFrom(clothes, { ...trip, from: trip.from + DAY, how: { sky } });

    expect(pieceWorn(packing, 1, 'outer')).toBeUndefined();
  });
});
