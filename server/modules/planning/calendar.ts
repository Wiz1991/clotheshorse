// Events in somebody's calendars become plans, and long ones a suggestion to pack.
import { DAY, eventIn } from '../../../shared/logic.ts';
import type { Occasion, Plan } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { id } from '../../core/store.ts';
import { notify, unnotify } from '../notifications/notifications.ts';
import type { CalendarEvent } from './calendar-events.ts';
import {
  calendarsOf,
  type FetchedCalendar,
  fetchCalendars,
  shortHash,
} from './calendar-sources.ts';
import { learnTitles, occasionOf, titleKey } from './calendar-titles.ts';
import { tripTo } from './calendar-trips.ts';
import { dayKey } from './dates.ts';

export { readCalendar } from './calendar-events.ts';
export { dayKey } from './dates.ts';

const AHEAD = 21 * DAY;
/** How long a plan that is over stays, as history. */
const HISTORY = 3 * DAY;

/** An event, and the calendars it is in. */
type SharedEvent = CalendarEvent & { from: string[] };
/** What a calendar says about a plan. */
type Given = Pick<Plan, 'title' | 'occ' | 'at' | 'place'>;
interface WantedPlan {
  event: SharedEvent;
  given: Given;
}
/** What the calendar said last time, and which calendars said it. */
interface Kept {
  plans: Record<string, { given: Given; from: string[] }>;
  trips: Record<string, string[]>;
}
const KEPT = 'calendar:kept';

export async function syncCalendar(dresser: Dresser, now = Date.now()) {
  const { store } = dresser;
  const calendars = calendarsOf(dresser);
  const hasCalendar = calendars.google || calendars.addresses.length > 0;
  const kept = store.kv<Kept>(KEPT) ?? { plans: {}, trips: {} };
  const today = new Date(now).setHours(0, 0, 0, 0);
  const fetched = await fetchCalendars(dresser, calendars, today, now + AHEAD);
  const calendarsNow = calendarsOf(dresser);
  if (
    calendars.addresses.join() !== calendarsNow.addresses.join() ||
    calendars.google !== calendarsNow.google
  ) {
    return; // changed while we were reading, the next run is already waiting
  }

  const events = mergeCalendars(fetched);
  const trips = events.flatMap(event => {
    const place = tripTo(event);
    return place === null ? [] : [{ event, place }];
  });
  const tripIds = new Set(trips.map(({ event }) => event.uid));
  const planned = events.filter(
    event => !tripIds.has(event.uid) && isShort(event) && event.at >= today,
  );
  const wanted = onePerDay(await wantedPlans(dresser, planned));

  const failed = new Set(fetched.filter(one => !one.events).map(one => one.key));
  const plans = updatePlans(dresser, wanted, { kept, failed, now, today, hasCalendar });
  const suggested = await suggestPacking(dresser, trips, now);
  const stillSuggested = takeBackSuggestions(dresser, { kept, failed, suggested });
  store.setKv(KEPT, hasCalendar ? { plans, trips: { ...suggested, ...stillSuggested } } : null);

  const count = Object.keys(plans).length;
  const error = fetched.find(one => one.error)?.error;
  markCalendar(dresser, hasCalendar, count, error);
  return { plans: count, error };
}
/** What Settings says about the calendars. */
function markCalendar(dresser: Dresser, hasCalendar: boolean, count: number, error?: string) {
  if (!hasCalendar) {
    mark(dresser, 'calendar', 'off');
  } else if (error) {
    mark(dresser, 'calendar', 'error', error);
  } else {
    const noun = count === 1 ? 'plan' : 'plans';
    mark(dresser, 'calendar', 'on', `${count} ${noun} in the next three weeks`);
  }
}

function mergeCalendars(fetched: FetchedCalendar[]): SharedEvent[] {
  const events = new Map<string, SharedEvent>();
  for (const calendar of fetched) {
    for (const event of calendar.events ?? []) {
      const known = events.get(event.uid);
      if (known) {
        known.from.push(calendar.key);
      } else {
        events.set(event.uid, { ...event, from: [calendar.key] });
      }
    }
  }
  return [...events.values()];
}
const isShort = ({ at, end, allDay }: CalendarEvent) => end - at < (allDay ? 2 * DAY : DAY);

/* ---------- plans ---------- */
/** The events that clothes matter for, earliest first. */
async function wantedPlans(dresser: Dresser, events: SharedEvent[]): Promise<WantedPlan[]> {
  const unclear = events.filter(event => occasionOf(event.title, event.allDay) === null);
  const learned = await learnTitles(
    dresser,
    unclear.map(event => event.title),
  );
  return events
    .flatMap(event => {
      const occ = occasionOf(event.title, event.allDay) ?? learned[titleKey(event.title)];
      if (!occ) {
        return [];
      }
      const given: Given = {
        title: event.title.slice(0, 80),
        occ,
        at: startOf(event, occ),
        ...(event.where && { place: event.where }),
      };
      return [{ event, given }];
    })
    .sort((one, other) => one.given.at - other.given.at);
}
const USUAL_HOUR: Record<Occasion, number> = {
  casual: 11,
  street: 18,
  smartcasual: 12,
  smart: 12,
  sporty: 10,
};
/** An all-day event has no hour, so take the usual one for that occasion. */
function startOf(event: CalendarEvent, occasion: Occasion) {
  if (!event.allDay) {
    return event.at;
  }
  const start = new Date(event.at);
  const kind = eventIn(event.title);
  if (kind === 'date' || kind === 'evening') {
    return start.setHours(19, 30, 0, 0);
  }
  return start.setHours(kind === 'work' ? 9 : USUAL_HOUR[occasion], 0, 0, 0);
}
/** Nobody changes between two meetings: one plan a day for each kind of thing, and a lunch only when nothing dressier happens. */
function onePerDay(wanted: WantedPlan[]): WantedPlan[] {
  const occasionsByDay = new Map<string, Set<Occasion>>();
  for (const { given } of wanted) {
    const day = dayKey(given.at);
    occasionsByDay.set(day, (occasionsByDay.get(day) ?? new Set()).add(given.occ));
  }
  const taken = new Set<string>();
  return wanted.filter(({ given }) => {
    const day = dayKey(given.at);
    const kind = day + (eventIn(given.title) ?? given.occ);
    const isOutdressed = given.occ === 'casual' && occasionsByDay.get(day)!.size > 1;
    if (taken.has(kind) || isOutdressed) {
      return false;
    }
    taken.add(kind);
    return true;
  });
}

interface LastSync {
  kept: Kept;
  /** The calendars that did not answer this time. */
  failed: Set<string>;
}
interface PlanSync extends LastSync {
  now: number;
  today: number;
  hasCalendar: boolean;
}
/** Brings the plans in line with the calendars. Gives what to keep for the next time. */
function updatePlans({ store }: Dresser, wanted: WantedPlan[], sync: PlanSync): Kept['plans'] {
  const { kept } = sync;
  const existing = new Map<string, Plan>();
  for (const plan of store.all('plan')) {
    if (plan.source === 'calendar' && plan.uid) {
      existing.set(plan.uid, plan);
    }
  }
  const next: Kept['plans'] = {};
  const changed: Plan[] = [];
  const gone: string[] = [];
  for (const { event, given } of wanted) {
    const plan = existing.get(event.uid);
    next[event.uid] = { given, from: event.from };
    const updated: Plan = plan
      ? applyCalendar(plan, given, kept.plans[event.uid]?.given)
      : { id: id('p'), source: 'calendar', uid: event.uid, ...given };
    if (!plan || JSON.stringify(updated) !== JSON.stringify(plan)) {
      changed.push(updated);
    }
  }
  for (const [uid, plan] of existing) {
    if (next[uid]) {
      continue;
    }
    const last = kept.plans[uid];
    if (!staysWithoutEvent(plan, last, sync)) {
      gone.push(plan.id);
    } else if (last) {
      next[uid] = last;
    }
  }
  if (changed.length || gone.length) {
    store.change(() => {
      changed.forEach(plan => store.put('plan', plan));
      gone.forEach(planId => store.del('plan', planId));
    });
  }
  return next;
}
/** Whether a plan stays although no calendar has its event any more. */
function staysWithoutEvent(
  plan: Plan,
  last: Kept['plans'][string] | undefined,
  { failed, now, today, hasCalendar }: PlanSync,
): boolean {
  if (plan.at <= now - HISTORY) {
    return false;
  }
  // that calendar did not answer, so we do not know
  const isUnknown = !!last?.from.some(key => failed.has(key));
  // just past, still useful as history
  const isHistory = plan.at < today && hasCalendar;
  return isUnknown || isHistory;
}
/** Whatever differs from what the calendar said last time was changed by the person and stays; a changed hour moves along with the event. */
function applyCalendar(plan: Plan, given: Given, last: Given | undefined): Plan {
  const current: Given = plan;
  const keepChanged = <K extends keyof Given>(field: K): Given[K] =>
    last && current[field] !== last[field] ? current[field] : given[field];
  return {
    ...plan,
    title: keepChanged('title'),
    occ: keepChanged('occ'),
    at: last ? given.at + (plan.at - last.at) : given.at,
    place: keepChanged('place'),
  };
}

/* ---------- trips ---------- */
/** Suggest packing, never add a trip by ourselves. Gives the keys of the suggestions, with their calendars. */
async function suggestPacking(
  dresser: Dresser,
  trips: { event: SharedEvent; place: string }[],
  now: number,
): Promise<Kept['trips']> {
  const suggested: Kept['trips'] = {};
  const ownTrips = dresser.store.all('trip').filter(trip => trip.state !== 'done');
  for (const { event, place } of trips) {
    const key = 'trip-suggest:' + shortHash(event.uid);
    suggested[key] = event.from;
    const isAdded = ownTrips.some(
      trip => trip.from < event.end && trip.from + trip.days * DAY > event.at,
    );
    if (event.at <= now || isAdded) {
      unnotify(dresser, key);
      continue;
    }
    const days = Math.round((event.end - event.at) / DAY);
    const date = new Date(event.at).toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    await notify(dresser, {
      key,
      kind: 'trip',
      title: place ? `Pack for ${place}?` : 'Pack for your trip?',
      body: `${event.title.slice(0, 80)}, ${date}, ${days} days. Add it as a trip and Dresser plans what to take.`,
      link: '#plan',
      due: event.at,
    });
  }
  return suggested;
}
/** Takes back what no calendar says any more. Gives the suggestions of calendars that did not answer, those stay. */
function takeBackSuggestions(
  dresser: Dresser,
  { kept, failed, suggested }: LastSync & { suggested: Kept['trips'] },
): Kept['trips'] {
  const staying: Kept['trips'] = {};
  for (const [key, from] of Object.entries(kept.trips)) {
    if (suggested[key]) {
      continue;
    }
    if (from.some(calendar => failed.has(calendar))) {
      staying[key] = from;
    } else {
      unnotify(dresser, key);
    }
  }
  return staying;
}
