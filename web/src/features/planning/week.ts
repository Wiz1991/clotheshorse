// A week in Plan: its seven days, and everything that is worn on each of them. No drawing here.
import { DAY, isOnTrip, OCC, type Planned, pieces, wday } from '../../../../shared/logic.ts';
import type { Item, Occasion, State, Trip } from '../../../../shared/types.ts';

/**
 * past: worn on an earlier day. earlier: worn today and taken off again. now: on at the moment.
 * plan: still to come. trip: a day away, dressed from the suitcase.
 */
export interface DayOutfit {
  key: string;
  kind: 'past' | 'earlier' | 'now' | 'plan' | 'trip';
  title: string;
  /** when it starts; left out where the time says nothing */
  at?: number;
  /** what a day away is for */
  note?: string;
  occ: Occasion;
  items: Item[];
  isHome?: boolean;
  planned?: Planned;
  tripId?: string;
}
/** Dates are compared at noon, so an hour more or less in spring and autumn changes nothing. */
const getNoon = (at: number, plus = 0) => {
  const date = new Date(at);
  date.setDate(date.getDate() + plus);
  return date.setHours(12, 0, 0, 0);
};
/** The day turns at four in the morning. */
const getDayAt = (now: number) => getNoon(new Date(wday(now)).getTime());

/** Noon of each day from Monday to Sunday. `offset`: how many weeks from this one. */
export function getWeekDays(now: number, offset = 0): number[] {
  const today = getDayAt(now);
  const monday = getNoon(today, -((new Date(today).getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, index) => getNoon(monday, index));
}
/** How many weeks a moment is from this one. A plan stands on the date in the calendar, also at two in the morning. */
export const countWeeksTo = (now: number, at: number) =>
  Math.round((getWeekDays(getNoon(at))[0] - getWeekDays(now)[0]) / (7 * DAY));
export const isSameDay = (one: number, other: number) =>
  new Date(one).toDateString() === new Date(other).toDateString();
export const isToday = (day: number, now: number) => isSameDay(day, getDayAt(now));

/** "21 to 27 Dec", "28 Dec to 3 Jan". */
export function formatWeek(days: number[]): string {
  const [first, last] = [new Date(days[0]), new Date(days[6])];
  const month = (date: Date) => date.toLocaleDateString('en-GB', { month: 'short' });
  const start = month(first) === month(last) ? '' : ` ${month(first)}`;
  return `${first.getDate()}${start} to ${last.getDate()} ${month(last)}`;
}

export interface WeekSource {
  state: State;
  /** everything that is planned, far enough for the week that is shown */
  upcoming: Planned[];
  /** the clothes for at home, as they are now */
  home: Item[];
  /** the outfits of a trip, one for each day */
  tripDays: (trip: Trip) => { at: number; occ: Occasion; items: Item[]; what: string }[];
}
const findItems = (state: State, ids: string[]) =>
  ids.flatMap(id => state.items.find(item => item.id === id) ?? []);

/** What is worn on a day, in the order of the day. Days at home are left empty, except today. */
export function listOutfitsOn(day: number, source: WeekSource): DayOutfit[] {
  const { state, home } = source;
  const isNow = isToday(day, state.now);
  if (!isNow && day < state.now) {
    return listWornOn(day, state);
  }
  const isAway = state.trips.some(trip => isOnTrip(trip, state.now));
  const worn = isNow ? listWornToday(state, home) : [];
  return [
    ...worn.filter(outfit => !(outfit.isHome && isAway)),
    ...listTripOutfitsOn(day, source),
    ...listPlansOn(day, source),
  ];
}

function listWornOn(day: number, state: State): DayOutfit[] {
  return state.log
    .filter(entry => isToday(day, entry.at))
    .sort((one, other) => one.at - other.at)
    .map(
      (entry): DayOutfit => ({
        key: entry.id,
        kind: 'past',
        title: OCC[entry.occ].label,
        occ: entry.occ,
        items: findItems(state, entry.ids),
      }),
    )
    .filter(outfit => outfit.items.length > 0);
}

function listWornToday(state: State, home: Item[]): DayOutfit[] {
  const outings = state.day.filter(outing => !outing.home);
  const on = outings.findLast(outing => !outing.end);
  const outfits = outings.map(
    (outing): DayOutfit => ({
      key: outing.id,
      kind: outing === on ? 'now' : 'earlier',
      title: state.plans.find(plan => plan.id === outing.planId)?.title ?? OCC[outing.occ].label,
      at: outing.at,
      occ: outing.occ,
      items: findItems(state, outing.ids),
    }),
  );
  if (!on && home.length) {
    outfits.push({
      key: 'home',
      kind: 'now',
      title: 'Home',
      occ: 'casual',
      items: home,
      isHome: true,
    });
  }
  return outfits;
}

function listTripOutfitsOn(day: number, { state, tripDays }: WeekSource): DayOutfit[] {
  const isDressed = isToday(day, state.now) && !!state.wearing;
  if (isDressed) {
    return [];
  }
  return state.trips
    .filter(trip => trip.state !== 'done')
    .flatMap(trip =>
      tripDays(trip)
        .filter(entry => isSameDay(entry.at, day))
        .map(
          (entry): DayOutfit => ({
            key: `${trip.id}/${entry.at}`,
            kind: 'trip',
            title: trip.place,
            note: entry.what,
            occ: entry.occ,
            items: entry.items,
            tripId: trip.id,
          }),
        ),
    );
}

function listPlansOn(day: number, { state, upcoming }: WeekSource): DayOutfit[] {
  // a plan that was worn stands under what was worn today
  const wornPlans = new Set(isToday(day, state.now) ? state.day.map(outing => outing.planId) : []);
  return upcoming
    .filter(({ plan }) => isSameDay(plan.at, day) && !wornPlans.has(plan.id))
    .map(
      (planned): DayOutfit => ({
        key: planned.plan.id,
        kind: 'plan',
        title: planned.plan.title,
        at: planned.plan.at,
        occ: planned.plan.occ,
        items: planned.pick ? pieces(planned.pick.o) : [],
        planned,
      }),
    );
}

/** The outfit that was asked for, else the one that is on now, else the first. */
export const findChosenOutfit = (outfits: DayOutfit[], key?: string) =>
  outfits.find(outfit => outfit.key === key) ??
  outfits.find(outfit => outfit.kind === 'now') ??
  outfits[0];

const getTimeOn = (day: number, hour: number) => new Date(day).setHours(hour, 0, 0, 0);
/** When an outfit that is added goes on: in the morning, or in the evening when the day has one already. */
export function chooseTimeFor(day: number, now: number, hasOutfit: boolean): number {
  const usual = getTimeOn(day, hasOutfit || isToday(day, now) ? 19 : 9);
  if (usual > now) {
    return usual;
  }
  const next = new Date(now + 60 * 60_000).setMinutes(0, 0, 0);
  return isSameDay(next, day) ? next : getTimeOn(day, 23);
}
