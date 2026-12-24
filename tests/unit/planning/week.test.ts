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

const THURSDAY = new Date(2026, 11, 24, 15).getTime();
const HOUR = 36e5;
const dateOf = (at: number) => new Date(at).getDate();

function stateAt(now: number, more: Partial<State> = {}): State {
  const { items, plans, trips, outfits } = sample(now);
  return {
    items,
    plans,
    trips,
    outfits,
    log: [],
    day: [],
    again: [],
    drafts: [],
    notices: [],
    now,
    wearing: null,
    settings: { homeSet: ['s23', 's24'], likes: {}, warm: 0 },
    ...more,
  } as unknown as State;
}
const sourceOf = (state: State): WeekSource => ({
  state,
  upcoming: upcoming(state),
  home: state.items.filter(item => ['s23', 's24'].includes(item.id)),
  tripDays: () => [],
});

describe('the days of a week', () => {
  it('starts on Monday', () => {
    expect(getWeekDays(THURSDAY).map(dateOf)).toEqual([21, 22, 23, 24, 25, 26, 27]);
    expect(getWeekDays(new Date(2026, 11, 27, 12).getTime()).map(dateOf)).toEqual([
      21, 22, 23, 24, 25, 26, 27,
    ]);
  });
  it('still shows the evening before at two in the morning', () => {
    const night = new Date(2026, 11, 28, 2).getTime();
    expect(getWeekDays(night).map(dateOf)[0]).toBe(21);
  });
  it('finds the week of a plan in the small hours by its date', () => {
    expect(countWeeksTo(THURSDAY, new Date(2026, 11, 28, 2).getTime())).toBe(1);
  });
  it('has seven days when the clocks change', () => {
    const march = new Date(2027, 2, 26, 12).getTime();
    expect(getWeekDays(march).map(dateOf)).toEqual([22, 23, 24, 25, 26, 27, 28]);
    expect(getWeekDays(march, 1).map(dateOf)[0]).toBe(29);
  });
  it('names the month once, or both', () => {
    expect(formatWeek(getWeekDays(THURSDAY))).toBe('21 to 27 Dec');
    expect(formatWeek(getWeekDays(THURSDAY, 1))).toBe('28 Dec to 3 Jan');
  });
  it('counts the weeks to a date', () => {
    expect(countWeeksTo(THURSDAY, THURSDAY + 5 * 24 * HOUR)).toBe(1);
    expect(countWeeksTo(THURSDAY, THURSDAY - 4 * 24 * HOUR)).toBe(-1);
  });
});

describe('what is worn on a day', () => {
  it('lists plans of one day by their time', () => {
    const state = stateAt(THURSDAY);
    const drinks = {
      id: 'p9',
      title: 'Drinks',
      occ: 'casual',
      at: new Date(2026, 11, 25, 19, 30).getTime(),
      source: 'you',
    } as const;
    state.plans.push(drinks);
    const friday = listOutfitsOn(getWeekDays(THURSDAY)[4], sourceOf(state));
    expect(friday.map(outfit => outfit.title)).toEqual(['Office day', 'Drinks']);
    expect(friday.every(outfit => outfit.items.length > 1)).toBe(true);
  });
  it('shows past days from the log, and leaves days at home empty', () => {
    const log = [
      {
        id: 'w1',
        at: new Date(2026, 11, 21, 9).getTime(),
        ids: ['s7', 's16', 'gone'],
        occ: 'smart' as const,
      },
    ];
    const source = sourceOf(stateAt(THURSDAY, { log }));
    const [monday, tuesday] = getWeekDays(THURSDAY);
    expect(listOutfitsOn(monday, source)).toMatchObject([
      { kind: 'past', title: 'Smart', items: [{ id: 's7' }, { id: 's16' }] },
    ]);
    expect(listOutfitsOn(tuesday, source)).toEqual([]);
  });
  it('shows the clothes for at home today, and what was worn before them', () => {
    const day = [
      {
        id: 'o1',
        at: THURSDAY - 5 * HOUR,
        end: THURSDAY - HOUR,
        occ: 'casual' as const,
        ids: ['s7', 's16'],
        did: {},
      },
    ];
    const today = listOutfitsOn(getWeekDays(THURSDAY)[3], sourceOf(stateAt(THURSDAY, { day })));
    expect(today.map(outfit => [outfit.kind, outfit.title])).toEqual([
      ['earlier', 'Casual'],
      ['now', 'Home'],
    ]);
  });
  it('does not show a plan again once its outfit is on', () => {
    const state = stateAt(THURSDAY);
    state.plans.push({
      id: 'p9',
      title: 'Drinks',
      occ: 'casual',
      at: THURSDAY + HOUR,
      source: 'you',
    });
    state.day = [
      { id: 'o1', at: THURSDAY, occ: 'casual', planId: 'p9', ids: ['s7', 's16'], did: {} },
    ];
    const today = listOutfitsOn(getWeekDays(THURSDAY)[3], sourceOf(state));
    expect(today.map(outfit => [outfit.kind, outfit.title])).toEqual([['now', 'Drinks']]);
  });
});

describe('the time of an outfit that is added', () => {
  const [, , , today, friday] = getWeekDays(THURSDAY);
  const hourOf = (time: number) => new Date(time).getHours();
  it('is the morning, and the evening when there is one already', () => {
    expect(hourOf(chooseTimeFor(friday, THURSDAY, false))).toBe(9);
    expect(hourOf(chooseTimeFor(friday, THURSDAY, true))).toBe(19);
  });
  it('is never over today', () => {
    expect(hourOf(chooseTimeFor(today, THURSDAY, false))).toBe(19);
    expect(hourOf(chooseTimeFor(today, new Date(2026, 11, 24, 20, 30).getTime(), true))).toBe(21);
  });
});
