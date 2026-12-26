import { describe, expect, it } from 'vitest';
import { upcoming } from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { State } from '../../../shared/types.ts';
import {
  chooseTimeFor,
  countWeeksTo,
  formatWeek,
  getWeekDays,
  listOutfitsOn,
  type WeekSource,
} from '../../../web/src/features/planning/week.ts';
import { SAMPLE } from '../../fixtures/sample-clothes.ts';
import { aState, someSettings } from '../../fixtures/state.ts';
import { aPlan } from '../../fixtures/wardrobe.ts';

const THURSDAY = new Date(2026, 11, 24, 15).getTime();
const HOUR = 36e5;
const HOME_CLOTHES: string[] = [SAMPLE.sweatpants, SAMPLE.oldTee];
const dateOf = (at: number) => new Date(at).getDate();

/** The sample wardrobe with its plans. The settings say what is worn at home. */
function stateAt(now: number, details: Partial<State> = {}): State {
  const { items, plans, trips, outfits } = sample(now);
  return aState({
    now,
    items,
    plans,
    trips,
    outfits,
    settings: someSettings({ homeSet: HOME_CLOTHES }),
    ...details,
  });
}
const sourceOf = (state: State): WeekSource => ({
  state,
  upcoming: upcoming(state),
  home: state.items.filter(item => HOME_CLOTHES.includes(item.id)),
  tripDays: () => [],
});

describe('the days of a week', () => {
  it('starts today, and the one before ends yesterday', () => {
    expect(getWeekDays(THURSDAY).map(dateOf)).toEqual([24, 25, 26, 27, 28, 29, 30]);
    expect(getWeekDays(THURSDAY, -1).map(dateOf)).toEqual([17, 18, 19, 20, 21, 22, 23]);
  });

  it('still shows the evening before at two in the morning', () => {
    const night = new Date(2026, 11, 28, 2).getTime();

    expect(getWeekDays(night).map(dateOf)[0]).toBe(27);
  });

  it('has seven days when the clocks change', () => {
    const march = new Date(2027, 2, 26, 12).getTime();

    expect(getWeekDays(march).map(dateOf)).toEqual([26, 27, 28, 29, 30, 31, 1]);
    expect(getWeekDays(march, 1).map(dateOf)[0]).toBe(2);
  });

  it('names the month once, or both', () => {
    expect(formatWeek(getWeekDays(THURSDAY))).toBe('24 to 30 Dec');
    expect(formatWeek(getWeekDays(THURSDAY, 1))).toBe('31 Dec to 6 Jan');
  });
});

describe('the weeks to a date', () => {
  it('are counted forwards and back', () => {
    expect(countWeeksTo(THURSDAY, THURSDAY + 6 * 24 * HOUR)).toBe(0);
    expect(countWeeksTo(THURSDAY, THURSDAY + 7 * 24 * HOUR)).toBe(1);
    expect(countWeeksTo(THURSDAY, THURSDAY - 24 * HOUR)).toBe(-1);
    expect(countWeeksTo(THURSDAY, THURSDAY - 8 * 24 * HOUR)).toBe(-2);
  });

  it('go by the date of a plan, also in the small hours', () => {
    const nextThursdayAtTwo = new Date(2026, 11, 31, 2).getTime();

    expect(countWeeksTo(THURSDAY, nextThursdayAtTwo)).toBe(1);
  });
});

describe('what is worn on a day', () => {
  const [TODAY, FRIDAY] = getWeekDays(THURSDAY);
  const [, , , , MONDAY, TUESDAY] = getWeekDays(THURSDAY, -1);
  const jumperAndChinos: string[] = [SAMPLE.navyJumper, SAMPLE.chinos];
  const drinksAt = (at: number) => aPlan({ id: 'drinks', title: 'Drinks', occ: 'casual', at });

  it('lists plans of one day by their time', () => {
    const state = stateAt(THURSDAY);
    state.plans.push(drinksAt(new Date(2026, 11, 25, 19, 30).getTime()));

    const outfits = listOutfitsOn(FRIDAY, sourceOf(state));

    expect(outfits.map(outfit => outfit.title)).toEqual(['Office day', 'Drinks']);
    expect(outfits.every(outfit => outfit.items.length > 1)).toBe(true);
  });

  describe('in the past', () => {
    const worn = {
      id: 'worn-monday',
      at: new Date(2026, 11, 21, 9).getTime(),
      ids: [...jumperAndChinos, 'gone'],
      occ: 'smart' as const,
    };
    const source = sourceOf(stateAt(THURSDAY, { log: [worn] }));

    it('comes from the log, without garments that are gone', () => {
      expect(listOutfitsOn(MONDAY, source)).toMatchObject([
        {
          kind: 'past',
          title: 'Smart',
          items: [{ id: SAMPLE.navyJumper }, { id: SAMPLE.chinos }],
        },
      ]);
    });

    it('is nothing for a day at home', () => {
      expect(listOutfitsOn(TUESDAY, source)).toEqual([]);
    });
  });

  describe('today', () => {
    it('is what is worn at home, after what was worn before', () => {
      const morning = {
        id: 'morning',
        at: THURSDAY - 5 * HOUR,
        end: THURSDAY - HOUR,
        occ: 'casual' as const,
        ids: jumperAndChinos,
        did: {},
      };
      const source = sourceOf(stateAt(THURSDAY, { day: [morning] }));

      const outfits = listOutfitsOn(TODAY, source);

      expect(outfits.map(outfit => [outfit.kind, outfit.title])).toEqual([
        ['earlier', 'Casual'],
        ['now', 'Home'],
      ]);
    });

    it('does not show a plan again once its outfit is on', () => {
      const state = stateAt(THURSDAY);
      const drinks = drinksAt(THURSDAY + HOUR);
      state.plans.push(drinks);
      state.day = [
        {
          id: 'for-drinks',
          at: THURSDAY,
          occ: 'casual',
          planId: drinks.id,
          ids: jumperAndChinos,
          did: {},
        },
      ];

      const outfits = listOutfitsOn(TODAY, sourceOf(state));

      expect(outfits.map(outfit => [outfit.kind, outfit.title])).toEqual([['now', 'Drinks']]);
    });
  });
});

describe('the time of an outfit that is added', () => {
  const [today, friday] = getWeekDays(THURSDAY);
  const hourOf = (time: number) => new Date(time).getHours();

  it('is the morning, and the evening when there is one already', () => {
    expect(hourOf(chooseTimeFor(friday, THURSDAY, false))).toBe(9);
    expect(hourOf(chooseTimeFor(friday, THURSDAY, true))).toBe(19);
  });

  it('is never over today', () => {
    const evening = new Date(2026, 11, 24, 20, 30).getTime();

    expect(hourOf(chooseTimeFor(today, THURSDAY, false))).toBe(19);
    expect(hourOf(chooseTimeFor(today, evening, true))).toBe(21);
  });
});
