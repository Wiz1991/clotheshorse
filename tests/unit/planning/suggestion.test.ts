import { describe, expect, it } from 'vitest';
import { HOUR, look, type Outfit, pieces, upcoming, upper, wday } from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { Item, Occasion, Outing, State } from '../../../shared/types.ts';
import { findChosenTab, listStyleTabs } from '../../../web/src/components/stage/style-tabs.ts';
import { findLoadMates } from '../../../web/src/features/laundry/loads.ts';
import { findHomeOutfit } from '../../../web/src/features/today/home-outfit.ts';
import { explainNothing } from '../../../web/src/features/today/nothing-to-wear.ts';
import {
  findKeptForPlans,
  findUsualOccasion,
  suggest,
} from '../../../web/src/features/today/suggestion.ts';
import { startSession } from '../../../web/src/features/today/suggestion-session.ts';
import { onDay, TUESDAY, WEDNESDAY } from '../../fixtures/clock.ts';
import { SAMPLE } from '../../fixtures/sample-clothes.ts';
import { aState, someSettings } from '../../fixtures/state.ts';
import { aPlan } from '../../fixtures/wardrobe.ts';

type SessionChoices = Partial<ReturnType<typeof startSession>>;

const TUESDAY_MORNING = onDay(TUESDAY, 8);

/** The state of somebody with the sample wardrobe, its plans and its trip to Lisbon. */
function sampleState(details: Partial<State> = {}, now = TUESDAY_MORNING): State {
  const { settings, ...clothesAndPlans } = sample(now);
  return aState({ now, ...clothesAndPlans, settings: someSettings(settings), ...details });
}
const sampleItems = sample(TUESDAY_MORNING).items;
const [lisbon] = sample(TUESDAY_MORNING).trips;

const onlyItems = (...ids: string[]) => sampleItems.filter(item => ids.includes(item.id));
const itemsWithout = (...ids: string[]) => sampleItems.filter(item => !ids.includes(item.id));
const itemsWithStatus = (status: Item['status'], ids: string[]) =>
  sampleItems.map((item): Item => (ids.includes(item.id) ? { ...item, status } : item));
const idsOf = (items: Item[]) => items.map(item => item.id);

/** What the person has tapped in this session, on top of a fresh one. */
const sessionOf = (state: State, choices: SessionChoices = {}) => ({
  ...startSession(wday(state.now)),
  ...choices,
});
const suggestFor = (state: State, choices: SessionChoices = {}) =>
  suggest(state, upcoming(state), sessionOf(state, choices));

/** The outfit on the screen, as a session remembers it. */
const pinned = (outfit: Outfit, temp: number): SessionChoices['pin'] => ({
  o: Object.fromEntries(Object.entries(outfit).map(([part, item]) => [part, item.id])),
  temp,
  rain: false,
});

describe('the suggestion for today', () => {
  it('is something that is ready, never from the basket', () => {
    const { outfit } = suggestFor(sampleState());

    expect(outfit).toBeTruthy();
    expect(pieces(outfit!).every(piece => piece.status === 'ready')).toBe(true);
  });

  it('is the plan of today when it starts soon', () => {
    const state = sampleState({ plans: [aPlan({ id: 'meeting', at: onDay(TUESDAY, 10) })] });

    expect(suggestFor(state).planned?.plan.id).toBe('meeting');
  });

  it('is the chosen style instead of the plan', () => {
    const state = sampleState({ plans: [aPlan({ id: 'meeting', at: onDay(TUESDAY, 10) })] });

    expect(suggestFor(state, { occ: 'sporty' }).planned).toBeNull();
  });

  it('keeps a chosen piece through other suggestions, and a left out slot empty', () => {
    const { ready } = suggestFor(sampleState(), {
      lock: { bottom: SAMPLE.indigoJeans, outer: null },
    });

    expect(ready.length).toBeGreaterThan(1);
    for (const { o: outfit } of ready) {
      expect(outfit.bottom?.id).toBe(SAMPLE.indigoJeans);
      expect(outfit.outer).toBeUndefined();
    }
  });

  it('does not repeat a look already seen', () => {
    const state = sampleState();
    const firstLook = look(suggestFor(state).outfit!);

    const next = suggestFor(state, { seen: [firstLook] });

    expect(look(next.outfit!)).not.toBe(firstLook);
  });
});

describe('pieces kept back for a plan in the next days', () => {
  const clothesWithOneShirt = onlyItems(
    SAMPLE.navyJumper,
    SAMPLE.blueShirt,
    SAMPLE.indigoJeans,
    SAMPLE.chelseaBoots,
    SAMPLE.overcoat,
  );

  it('are not suggested', () => {
    const state = sampleState();
    const kept = findKeptForPlans(state, upcoming(state), state.now);

    const { ready } = suggestFor(state);

    for (const id of ready.flatMap(({ ids }) => ids)) {
      expect(kept.has(id)).toBe(false);
    }
  });

  it('are suggested when nothing else is ready, with the plan they were for', () => {
    const { outfit, kept } = suggestFor(sampleState({ items: clothesWithOneShirt, trips: [] }));

    expect(outfit?.bottom?.id).toBe(SAMPLE.indigoJeans);
    expect(kept.get(outfit!.top!.id)?.title).toBe('Office day');
  });

  it('do not include trousers, which can be worn again', () => {
    const { kept } = suggestFor(sampleState({ items: clothesWithOneShirt, trips: [] }));

    expect(kept.has(SAMPLE.indigoJeans)).toBe(false);
  });
});

describe('going out again', () => {
  const beforeGoingOut = sampleState();
  const { outfit: worn, context } = suggestFor(beforeGoingOut);
  const outside: State = {
    ...beforeGoingOut,
    wearing: { ids: idsOf(pieces(worn!)), since: beforeGoingOut.now, occ: 'casual' },
  };

  it('does not start with what is on', () => {
    expect(look(suggestFor(outside).outfit!)).not.toBe(look(worn!));
  });

  it('does not start with what is on when that is still on the screen', () => {
    const pin = pinned(worn!, context.temp);

    expect(look(suggestFor(outside, { pin }).outfit!)).not.toBe(look(worn!));
  });
});

describe('the outfit on the screen', () => {
  const state = sampleState();
  const { ready, context } = suggestFor(state);
  const onScreen = ready[1].o;
  const pin = pinned(onScreen, context.temp);

  it('stays through a refresh', () => {
    const aMinuteLater = { ...state, now: state.now + 60_000 };

    expect(look(suggestFor(aMinuteLater, { pin }).outfit!)).toBe(look(onScreen));
  });

  it('is dropped once a piece of it goes in the wash', () => {
    const topId = upper(onScreen)!.id;
    const topInBasket = { ...state, items: itemsWithStatus('basket', [topId]) };

    expect(upper(suggestFor(topInBasket, { pin }).outfit!)?.id).not.toBe(topId);
  });
});

describe('the suggestion on a trip', () => {
  it('comes out of the suitcase', () => {
    const packed: string[] = [
      SAMPLE.blueShirt,
      SAMPLE.navyJumper,
      SAMPLE.indigoJeans,
      SAMPLE.chelseaBoots,
    ];
    const state = sampleState({
      items: itemsWithStatus('packed', packed),
      trips: [{ ...lisbon, from: onDay(TUESDAY, 6), state: 'away', packed }],
    });

    const { trip, outfit } = suggestFor(state);

    expect(trip?.place).toBe('Lisbon');
    expect(outfit).toBeTruthy();
    expect(idsOf(pieces(outfit!)).every(id => packed.includes(id))).toBe(true);
  });

  describe('on a trip', () => {
    const packed = [
      SAMPLE.overcoat,
      SAMPLE.whiteShirt,
      SAMPLE.blackTee,
      SAMPLE.indigoJeans,
      SAMPLE.chelseaBoots,
    ];
    const forToday = [SAMPLE.blackTee, SAMPLE.indigoJeans, SAMPLE.chelseaBoots];
    const leftOn = (day: number) =>
      sampleState({
        items: itemsWithStatus('packed', packed),
        trips: [
          {
            ...lisbon,
            from: onDay(day, 11),
            acts: ['smartcasual', 'street', 'casual'],
            state: 'away',
            packed,
            swaps: { 1: forToday },
          },
        ],
      });
    const openTab = (state: State) => {
      const suggestion = {
        ...suggestFor(state),
        coming: upcoming(state),
        session: sessionOf(state),
      };
      return findChosenTab(state, suggestion, listStyleTabs(state, suggestion)).key;
    };

    it('opens with the style and the outfit the trip has for today', () => {
      const state = leftOn(TUESDAY - 1);

      expect(openTab(state)).toBe('street');
      expect(idsOf(pieces(suggestFor(state).outfit!)).sort()).toEqual([...forToday].sort());
    });

    it('stays at home until the day of the trip', () => {
      expect(openTab(leftOn(WEDNESDAY))).toBe('home');
    });

    it('is at home again when nobody finished the trip', () => {
      const state = leftOn(TUESDAY - 10);

      expect(suggestFor(state).trip).toBeNull();
      expect(openTab(state)).toBe('home');
    });
  });
});

describe('the usual style of a weekday', () => {
  const wornOn = (style: Occasion, days: number[]) =>
    days.map((day, index) => ({ id: `${style}${index}`, at: onDay(day, 8), ids: [], occ: style }));

  it('is learned from the same weekday, twice', () => {
    expect(findUsualOccasion(wornOn('smartcasual', [-7, -14]), TUESDAY_MORNING)).toBe(
      'smartcasual',
    );
  });

  it.each([
    { reason: 'it was only once', log: wornOn('smartcasual', [-7]) },
    { reason: 'it was another weekday', log: wornOn('smartcasual', [-1, -8]) },
    {
      reason: 'another style was as common',
      log: [...wornOn('smartcasual', [-7, -14]), ...wornOn('sporty', [-21, -28])],
    },
  ])('is casual when $reason', ({ log }) => {
    expect(findUsualOccasion(log, TUESDAY_MORNING)).toBe('casual');
  });
});

describe('the reason why there is no outfit', () => {
  const sayTime = (time: number) => new Date(time).toISOString();
  const reasonFor = (state: State, choices: SessionChoices = {}) =>
    explainNothing(state, suggestFor(state, choices), sayTime);

  it('sends somebody with an empty wardrobe to add clothes', () => {
    expect(reasonFor(sampleState({ items: [] })).link?.[0]).toBe('#add');
  });

  it('says when there are no shoes', () => {
    const items = itemsWithout(SAMPLE.trainers, SAMPLE.chelseaBoots, SAMPLE.loafers);

    expect(reasonFor(sampleState({ items, plans: [] })).title).toBe('No shoes yet');
  });

  it('offers a wash and says until when, when all trousers are in the basket', () => {
    const allTrousers = [SAMPLE.indigoJeans, SAMPLE.blackJeans, SAMPLE.chinos, SAMPLE.woolTrousers];
    const state = sampleState({
      items: itemsWithStatus('basket', allTrousers),
      plans: [],
      trips: [],
    });

    const { title, toWash } = reasonFor(state);

    expect(suggestFor(state).outfit).toBeNull();
    const cleanAgain = title.match(/^Nothing clean until (.+)$/);
    expect(cleanAgain).toBeTruthy();
    expect(Date.parse(cleanAgain![1])).toBeGreaterThan(state.now + 10 * HOUR);
    expect(toWash!.length).toBeGreaterThan(0);
    expect(toWash!.every(item => item.status === 'basket')).toBe(true);
  });

  it('names the pieces that are lacking when nothing is dressy enough', () => {
    const items = onlyItems(
      SAMPLE.whiteTee,
      SAMPLE.blackTee,
      SAMPLE.indigoJeans,
      SAMPLE.trainers,
    ).map(item => ({ ...item, f: 1.8 }));

    expect(reasonFor(sampleState({ items, plans: [] }), { occ: 'smart' }).title).toBe(
      'No top or bottoms or shoes for smart',
    );
  });

  describe('on a trip', () => {
    const awayWith = (packed: string[]) =>
      sampleState({
        items: itemsWithStatus('basket', [SAMPLE.whiteShirt]),
        trips: [{ ...lisbon, from: onDay(TUESDAY, 6), state: 'away', packed }],
        plans: [
          aPlan({
            title: 'Gallery opening',
            at: onDay(WEDNESDAY, 19),
            ids: [SAMPLE.overcoat, SAMPLE.whiteShirt, SAMPLE.woolTrousers, SAMPLE.loafers],
          }),
        ],
      });

    it('says when nothing is packed', () => {
      const state = awayWith([]);

      expect(reasonFor(state).title).toBe('Nothing packed');
    });
  });
});

describe('washing for plans', () => {
  it.each([
    {
      load: 'light',
      piece: SAMPLE.whiteShirt,
      others: [SAMPLE.cottonPyjamas, SAMPLE.loungeTee],
    },
    {
      load: 'dark',
      piece: SAMPLE.blackTee,
      others: [SAMPLE.blackJeans, SAMPLE.trainingTee, SAMPLE.oldHoodie],
    },
  ])('puts only the same load together: $load', ({ piece, others }) => {
    expect(idsOf(findLoadMates(sampleItems, onlyItems(piece)))).toEqual(others);
  });
});

describe('at home', () => {
  it('shows the usual home clothes when nothing is on', () => {
    const { on, items } = findHomeOutfit(sampleState());

    expect(on).toBeUndefined();
    expect(idsOf(items)).toEqual([SAMPLE.sweatpants, SAMPLE.oldTee]);
  });

  it('shows what is on first, and then the rest of the home clothes', () => {
    const state = sampleState({
      day: [
        {
          id: 'at home',
          at: TUESDAY_MORNING - HOUR,
          occ: 'casual',
          ids: [SAMPLE.oldTee, SAMPLE.whiteTee],
          did: {},
          home: true,
        },
      ],
    });

    const { on, items } = findHomeOutfit(state);

    expect(on!.id).toBe('at home');
    expect(idsOf(items)).toEqual([SAMPLE.oldTee, SAMPLE.whiteTee, SAMPLE.sweatpants]);
  });
});

describe('the row of tabs', () => {
  /** The suggestion as the screen gets it, with the plans and the session. */
  const onScreen = (state: State, choices: SessionChoices = {}) => ({
    ...suggestFor(state, choices),
    coming: upcoming(state),
    session: sessionOf(state, choices),
  });

  describe('at noon, at home', () => {
    const state = sampleState(
      {
        plans: [
          aPlan({ id: 'dinner', title: 'Dinner at Kiln', at: onDay(TUESDAY, 19) }),
          aPlan({ id: 'breakfast', occ: 'casual', at: onDay(TUESDAY, 5) }),
          aPlan({ id: 'office', at: onDay(WEDNESDAY, 9) }),
        ],
      },
      onDay(TUESDAY, 12),
    );
    const tabs = listStyleTabs(state, onScreen(state));

    it('has home, what is planned today and still to come, and the styles', () => {
      expect(tabs.map(tab => tab.key)).toEqual([
        'home',
        'plan:dinner',
        'casual',
        'street',
        'smartcasual',
        'smart',
        'sporty',
      ]);
      expect(tabs[1]).toMatchObject({ label: 'Dinner at Kiln', note: '19:00' });
    });

    it('shows home until something is picked', () => {
      expect(findChosenTab(state, onScreen(state), tabs).key).toBe('home');
    });

    it('shows a style that is picked', () => {
      expect(findChosenTab(state, onScreen(state, { occ: 'street' }), tabs).key).toBe('street');
    });

    it('shows a plan that is picked, with an outfit for it', () => {
      const screen = onScreen(state, { planId: 'dinner' });

      expect(findChosenTab(state, screen, tabs).key).toBe('plan:dinner');
      expect(screen.outfit!.shoes).toBeTruthy();
    });
  });

  describe('in the evening, outside', () => {
    const outsideIn = (outing: Outing) =>
      sampleState(
        { plans: [aPlan({ id: 'dinner', at: onDay(TUESDAY, 18) })], day: [outing] },
        onDay(TUESDAY, 19),
      );
    const outing: Outing = {
      id: 'outing',
      at: onDay(TUESDAY, 18),
      occ: 'smartcasual',
      ids: [SAMPLE.whiteTee, SAMPLE.indigoJeans],
      did: {},
    };

    it('shows the outfit that is on first', () => {
      const state = outsideIn(outing);
      const tabs = listStyleTabs(state, onScreen(state), outing);

      expect(findChosenTab(state, onScreen(state), tabs, outing).key).toBe('smartcasual');
    });

    it('has home a tap away', () => {
      const state = outsideIn(outing);
      const tabs = listStyleTabs(state, onScreen(state), outing);

      expect(findChosenTab(state, onScreen(state, { home: true }), tabs, outing).key).toBe('home');
    });

    it('shows the plan the outfit was for, and has it once', () => {
      const outingForDinner: Outing = { ...outing, planId: 'dinner' };
      const state = outsideIn(outingForDinner);

      const tabs = listStyleTabs(state, onScreen(state), outingForDinner);

      expect(tabs.filter(tab => tab.planId)).toHaveLength(1);
      expect(findChosenTab(state, onScreen(state), tabs, outingForDinner).key).toBe('plan:dinner');
    });
  });
});
