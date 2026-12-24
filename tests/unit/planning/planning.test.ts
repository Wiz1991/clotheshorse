// Two weeks of plans, suitcases and "dinner on friday at 8".
import { describe, expect, it } from 'vitest';
import {
  after,
  availFor,
  civil,
  DAY,
  pack,
  parseAsk,
  tripAt,
  turnaround,
  upcoming,
  upper,
  washTasks,
} from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { Item, Outing, Plan, State, Trip } from '../../../shared/types.ts';
import {
  FRIDAY,
  onDay,
  SATURDAY,
  SUNDAY,
  THURSDAY,
  TUESDAY,
  WEDNESDAY,
} from '../../fixtures/clock.ts';
import { SAMPLE } from '../../fixtures/sample-clothes.ts';
import { aState } from '../../fixtures/state.ts';
import { aPlan, aTrip } from '../../fixtures/wardrobe.ts';

const TUESDAY_MORNING = onDay(TUESDAY, 10);
const NEXT_WEEK = 7;

/** The sample wardrobe, all of it clean and not worn for a while. */
const cleanClothes = sample(TUESDAY_MORNING).items.map(
  (item): Item => ({
    ...item,
    status: 'ready',
    wears: 0,
    washAt: undefined,
    load: undefined,
    last: TUESDAY_MORNING - 20 * DAY,
  }),
);
const sampleItem = (id: string) => cleanClothes.find(item => item.id === id)!;
const blueShirt = sampleItem(SAMPLE.blueShirt);

/** One outfit for smart casual, and nothing to change into. */
const SHIRT_TROUSERS_LOAFERS: string[] = [SAMPLE.blueShirt, SAMPLE.woolTrousers, SAMPLE.loafers];
const onlyOneOutfit = cleanClothes.filter(item => SHIRT_TROUSERS_LOAFERS.includes(item.id));

const aWeek = (details: Partial<State> = {}) =>
  aState({ now: TUESDAY_MORNING, items: cleanClothes, ...details });

/** A smart casual plan that is called by its id. */
const planAt = (at: number, id: string, details: Partial<Plan> = {}) =>
  aPlan({ id, title: id, occ: 'smartcasual', at, ...details });

const saturdayInLisbon = (details: Partial<Trip> = {}) =>
  aTrip({
    from: onDay(SATURDAY, 9),
    days: 4,
    acts: ['casual', 'smartcasual'],
    temp: 12,
    rain: false,
    state: 'planned',
    ...details,
  });

const idsOf = (items: Item[]) => items.map(item => item.id);

describe('outfits for the plans of two weeks', () => {
  it('stay the same for two things of one kind on a day', () => {
    const state = aWeek({
      plans: [planAt(onDay(WEDNESDAY, 9), 'desk'), planAt(onDay(WEDNESDAY, 12), 'lunch')],
    });

    const [desk, lunch] = upcoming(state);

    expect(lunch.same?.id).toBe('desk');
    expect(lunch.pick?.ids).toEqual(desk.pick?.ids);
  });

  it('do not have the same top on two days in a row', () => {
    const state = aWeek({
      plans: [planAt(onDay(WEDNESDAY, 9), 'first'), planAt(onDay(THURSDAY, 9), 'second')],
    });

    const [first, second] = upcoming(state);

    expect(upper(first.pick!.o)!.id).not.toBe(upper(second.pick!.o)!.id);
  });

  it('are still found when the wardrobe is tiny, and marked when they clash', () => {
    const plans = [WEDNESDAY, THURSDAY, FRIDAY].map(day =>
      planAt(onDay(day, 9), `day ${day}`, { temp: 21, rain: false }),
    );

    const planned = upcoming(aWeek({ items: onlyOneOutfit, plans }));

    expect(planned.every(({ pick }) => pick)).toBe(true);
    expect(planned.some(({ clash }) => clash)).toBe(true);
  });

  it('are worked out once per state, also for a shorter span', () => {
    const state = aWeek({
      plans: [
        planAt(onDay(WEDNESDAY, 9), 'soon'),
        planAt(onDay(NEXT_WEEK + THURSDAY, 9), 'next week'),
      ],
    });

    const nextThreeDays = upcoming(state, 3);

    expect(nextThreeDays).toHaveLength(1);
    expect(upcoming(state)[0]).toBe(nextThreeDays[0]);
  });

  it('are quick with four hundred pieces', () => {
    const manyClothes = Array.from({ length: 16 }, (_, copy) =>
      cleanClothes.map(item => ({ ...item, id: `${item.id}-${copy}` })),
    ).flat();
    const plans = Array.from({ length: 10 }, (_, index) =>
      planAt(onDay(index + 1, 9), `plan ${index}`, {
        occ: index % 4 === 2 ? 'casual' : 'smartcasual',
      }),
    );
    const state = aWeek({ items: manyClothes, plans });

    const start = performance.now();
    upcoming(state);

    expect(performance.now() - start).toBeLessThan(3000);
  });
});

describe('plans during a trip', () => {
  it('take their outfit from the suitcase, and nothing is kept back or washed for them', () => {
    const state = aWeek({
      trips: [saturdayInLisbon()],
      plans: [planAt(onDay(SUNDAY, 20), 'talk')],
    });

    const [talk] = upcoming(state);

    const secondDay = pack(state, state.trips[0]).days[1];
    expect(talk.away?.day).toBe(1);
    expect(talk.pick?.ids).toEqual(secondDay.outfit?.ids);
    expect(talk.reserve).toEqual([]);
  });

  it('end with the evening of the way back', () => {
    const state = aWeek({
      trips: [saturdayInLisbon()],
      plans: [
        planAt(onDay(SUNDAY, 20), 'talk'),
        planAt(onDay(NEXT_WEEK + TUESDAY, 20), 'back home', { occ: 'casual' }),
      ],
    });

    const [, backHome] = upcoming(state);

    expect(backHome.away).toBeUndefined();
  });

  it.each([
    { time: 'an hour before it starts', at: onDay(SATURDAY, 8), day: undefined },
    { time: 'an hour after it starts', at: onDay(SATURDAY, 10), day: 0 },
    { time: 'at noon on the last day', at: onDay(NEXT_WEEK + TUESDAY, 12), day: 3 },
    { time: 'in the evening of the last day', at: onDay(NEXT_WEEK + TUESDAY, 19), day: undefined },
    { time: 'two days later', at: onDay(NEXT_WEEK + THURSDAY, 9), day: undefined },
  ])('know the day of the trip $time: $day', ({ at, day }) => {
    const found = tripAt(aWeek({ trips: [saturdayInLisbon()] }), at);

    if (day === undefined) {
      expect(found).toBeNull();
    } else {
      expect(found?.day).toBe(day);
    }
  });
});

describe('what a plan wears is in the laundry after it', () => {
  const WARM_AND_DRY = { temp: 21, rain: false };
  const wednesday = planAt(onDay(WEDNESDAY, 9), 'wednesday', WARM_AND_DRY);
  const saturday = planAt(onDay(SATURDAY, 9), 'saturday', WARM_AND_DRY);
  const washShirtBefore = (at: number) => civil(at - turnaround(blueShirt));

  it('so no shirt is worn twice while there are others, in plans and in the suitcase', () => {
    const state = aWeek({
      plans: [
        planAt(onDay(WEDNESDAY, 9), 'office'),
        planAt(onDay(FRIDAY, 19), 'dinner'),
        planAt(onDay(SATURDAY, 9), 'desk'),
      ],
      trips: [saturdayInLisbon({ from: onDay(NEXT_WEEK - 1, 8), days: 3 })],
    });

    const planned = upcoming(state);
    const packing = pack(state, state.trips[0]);

    const wornOnce = [...planned.flatMap(({ pick }) => pick!.ids), ...idsOf(packing.list)].filter(
      id => after(sampleItem(id)) === 'laundry',
    );
    expect(wornOnce.length).toBeGreaterThan(3);
    expect(new Set(wornOnce).size).toBe(wornOnce.length);
    expect(planned.some(({ clash, answer }) => clash || answer.wash)).toBe(false);
    expect(packing.wash).toEqual([]);
  });

  it('so it says by when to wash a shirt when there is nothing else', () => {
    const state = aWeek({ items: onlyOneOutfit, plans: [wednesday, saturday] });

    const [first, second] = upcoming(state);

    expect(first.pick!.ids).toContain(SAMPLE.blueShirt);
    expect(first.answer.wash).toBeNull();
    expect(second.pick!.ids).toContain(SAMPLE.blueShirt);
    expect(second.answer.ready).toEqual([]);
    expect(second.clash).toBeUndefined();
    expect(idsOf(second.answer.wash!.need)).toEqual([SAMPLE.blueShirt]);
    expect(second.answer.wash!.by).toBe(washShirtBefore(saturday.at));
    expect(second.answer.wash!.by).toBeGreaterThan(onDay(THURSDAY, 4));
  });

  describe('when the same outfit was chosen by hand for three plans', () => {
    const chosen = { ids: SHIRT_TROUSERS_LOAFERS };
    const state = aWeek({
      plans: [
        planAt(onDay(WEDNESDAY, 9), 'wednesday', chosen),
        planAt(onDay(THURSDAY, 9), 'thursday', chosen),
        planAt(onDay(SATURDAY, 9), 'saturday', chosen),
      ],
    });
    const [, onThursday, onSaturday] = upcoming(state);

    it('keeps it, and marks the plan that leaves no time to wash', () => {
      expect(onThursday.pick!.ids.toSorted()).toEqual(SHIRT_TROUSERS_LOAFERS.toSorted());
      expect(onThursday.clash).toMatchObject({
        item: { id: SAMPLE.blueShirt },
        with: { title: 'wednesday' },
      });
    });

    it('keeps it, and asks for a wash where there is time', () => {
      expect(onSaturday.pick!.ids.toSorted()).toEqual(SHIRT_TROUSERS_LOAFERS.toSorted());
      expect(onSaturday.clash).toBeUndefined();
      expect(idsOf(onSaturday.answer.wash!.need)).toEqual([SAMPLE.blueShirt]);
    });

    it('knows for each plan whether the shirt is clean, not counting the plan itself', () => {
      expect(availFor(state, onDay(WEDNESDAY, 9), 'wednesday')(blueShirt).k).toBe('yes');
      expect(availFor(state, onDay(SATURDAY, 9), 'saturday')(blueShirt).k).toBe('wash');
    });
  });

  describe('but only what goes in the laundry, and only from the next day', () => {
    const state = aWeek({
      plans: [planAt(onDay(WEDNESDAY, 9), 'wednesday', { ids: SHIRT_TROUSERS_LOAFERS })],
    });

    it('so everything but the shirt can be worn the next morning', () => {
      const availableOnThursday = availFor(state, onDay(THURSDAY, 9));

      for (const item of cleanClothes) {
        const expected = item.id === SAMPLE.blueShirt ? 'no' : 'yes';
        expect(availableOnThursday(item).k, item.name).toBe(expected);
      }
    });

    it('so everything can be worn again the same evening', () => {
      const availableThatEvening = availFor(state, onDay(WEDNESDAY, 20));

      for (const item of cleanClothes) {
        expect(availableThatEvening(item).k, item.name).toBe('yes');
      }
    });
  });
});

describe('what is on now', () => {
  const outing: Outing = {
    id: 'outing',
    at: onDay(TUESDAY, 9),
    occ: 'smartcasual',
    ids: SHIRT_TROUSERS_LOAFERS,
    did: {},
  };
  const wearingTheShirt = (details: Partial<State> = {}) =>
    aWeek({
      day: [outing],
      wearing: { ids: outing.ids, since: outing.at, occ: outing.occ },
      plans: [planAt(onDay(WEDNESDAY, 9), 'wednesday')],
      ...details,
    });
  const shirtTomorrow = (state: State) => availFor(state, onDay(WEDNESDAY, 9))(blueShirt).k;

  it('is not suggested for tomorrow', () => {
    const [tomorrow] = upcoming(wearingTheShirt());

    expect(tomorrow.pick!.ids).not.toContain(SAMPLE.blueShirt);
    expect(shirtTomorrow(wearingTheShirt())).toBe('no');
  });

  it('is also known from older data, which has no outfits of the day', () => {
    const olderState = { ...wearingTheShirt(), day: undefined } as unknown as State;

    expect(shirtTomorrow(olderState)).toBe('no');
  });

  it('can be worn tomorrow when it is marked to wear again', () => {
    expect(shirtTomorrow(wearingTheShirt({ again: [SAMPLE.blueShirt] }))).toBe('yes');
  });

  it('can be worn tomorrow when it was put with the worn ones', () => {
    const putAway: Outing = { ...outing, did: { [SAMPLE.blueShirt]: 'worn' } };

    expect(shirtTomorrow(wearingTheShirt({ day: [putAway] }))).toBe('yes');
  });
});

describe('a wash for a plan', () => {
  const WARM_AND_DRY = { temp: 21, rain: false };
  const plans = [
    planAt(onDay(WEDNESDAY, 9), 'wednesday', WARM_AND_DRY),
    planAt(onDay(SATURDAY, 9), 'saturday', WARM_AND_DRY),
  ];

  it('is not asked for before the piece has been worn', () => {
    expect(washTasks(aWeek({ items: onlyOneOutfit, plans }))).toEqual([]);
  });

  it('is asked for once the piece has been worn', () => {
    const wornOnWednesday: Outing = {
      id: 'outing',
      at: onDay(WEDNESDAY, 9),
      end: onDay(WEDNESDAY, 18),
      occ: 'smartcasual',
      planId: 'wednesday',
      ids: SHIRT_TROUSERS_LOAFERS,
      did: {},
    };

    const [task] = washTasks(
      aWeek({
        now: onDay(WEDNESDAY, 19),
        items: onlyOneOutfit,
        plans,
        day: [wornOnWednesday],
      }),
    );

    expect(task).toMatchObject({ title: 'saturday', must: true });
    expect(idsOf(task.items)).toEqual([SAMPLE.blueShirt]);
    expect(task.by).toBe(civil(onDay(SATURDAY, 9) - turnaround(blueShirt)));
  });
});

describe('a suitcase', () => {
  it('only counts what was packed once you are away', () => {
    const packedIds = idsOf(pack(aWeek(), saturdayInLisbon()).list);
    const items = cleanClothes.map(
      (item): Item => (packedIds.includes(item.id) ? { ...item, status: 'packed' } : item),
    );

    const away = pack(aWeek({ items }), saturdayInLisbon({ state: 'away', packed: packedIds }));

    expect(away.list.length).toBeGreaterThan(0);
    expect(idsOf(away.list).every(id => packedIds.includes(id))).toBe(true);
  });
});

describe('a plan that was typed', () => {
  it.each([
    {
      typed: 'dinner on friday at 8',
      style: 'smartcasual',
      at: onDay(FRIDAY, 20),
      title: 'Dinner',
    },
    { typed: 'Office tomorrow', style: 'smartcasual', at: onDay(WEDNESDAY, 9), title: 'Office' },
    {
      typed: 'wedding 9 january at 14:30',
      style: 'smart',
      at: new Date(2027, 0, 9, 14, 30).getTime(),
      title: 'Wedding',
    },
  ])('has a style, a time and a title: "$typed"', ({ typed, style, at, title }) => {
    expect(parseAsk(typed, TUESDAY_MORNING)).toMatchObject({ occ: style, at, title });
  });

  it('can have a short month and a time without "at"', () => {
    const { at, title } = parseAsk('theatre 31 dec 19:30', TUESDAY_MORNING);

    expect(at).toBe(new Date(2026, 11, 31, 19, 30).getTime());
    expect(title).toBe('Theatre');
  });

  it('leaves the day open when none was said', () => {
    expect(parseAsk('something nice', TUESDAY_MORNING).at).toBeNull();
  });
});
