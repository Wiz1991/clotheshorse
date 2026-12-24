// What people do on a trip, how it is written and what to wear for it.

import { cap } from '../clothes/names.ts';
import { asStyle, EVENTS, type Event } from '../clothes/occasions.ts';
import type { Occasion, Trip } from '../types.ts';
import { daysOf, REFS, type Ref, refsIn } from './dates.ts';
import { NUMBER, numberOf, type Reading, take } from './reading.ts';
import type { Doing } from './said.ts';

/** `many`: without a number it fills the trip. Without a name it is called what they wrote. */
const ACTIVITIES: [words: RegExp, Event, name: string, many?: boolean][] = [
  [/hik(?:es?|ing)|trek(?:king|s)?/, 'sport', 'Hiking', true],
  [/running|a run|runs|jogging/, 'sport', 'Running'],
  [/gym|work ?outs?|training/, 'sport', 'Gym'],
  [/cycling|bik(?:e|ing)/, 'sport', 'Cycling', true],
  [/climbing/, 'sport', 'Climbing', true],
  [/ski(?:ing)?|snowboarding/, 'sport', 'Skiing', true],
  [/surfing/, 'sport', 'Surfing', true],
  [/tennis|padel|football|golf|yoga/, 'sport', ''],
  [/beach|pool|swimming|snorkell?ing/, 'day', '', true],
  [/weddings?|funeral|gala|ceremony|graduation/, 'formal', ''],
  [/date night|a date/, 'date', 'Date'],
  [/dinners?|restaurants?/, 'evening', 'Dinner'],
  [/party|theatre|theater|opera|concert|drinks/, 'evening', ''],
  [/client meetings?|work|office|meetings?|conference|clients?|interview/, 'work', '', true],
  [/free|rest/, 'day', 'Free day'],
  [/sightseeing|museums?|shopping|friends|family|relaxing/, 'day', '', true],
];
const styleFor = (event: Event) => EVENTS.find(([name]) => name === event)![1];
/** All of them, as text for a regular expression. */
const ACTIVITY = ACTIVITIES.map(([words]) => words.source).join('|');
const NICE = '(?:(?:nice|good|fancy|smart|big|small|long|short|full|whole|proper)\\s+)*';

/** `on`: on these days. `count`: on so many. `isEveryDay`: on all of them. */
function doingOf(
  words: string,
  { on, count, isEveryDay }: { on?: Ref[]; count?: number; isEveryDay?: boolean },
): Doing[] {
  const activity = ACTIVITIES.find(([known]) =>
    new RegExp(`^(?:${known.source})$`, 'i').test(words),
  );
  if (!activity) {
    return [];
  }
  const [, event, name, many] = activity;
  const what = name || cap(words.toLowerCase().replace(/^an? /, ''));
  const doing = { event, occ: styleFor(event), what };
  if (on) {
    return [{ ...doing, on }];
  }
  return isEveryDay || (!count && many) ? [{ ...doing, all: true }] : [{ ...doing, n: count ?? 1 }];
}

/** "a hiking trip", "Friday a client meeting", "3 days of hiking", "the gym twice". */
export function readActivities(reading: Reading) {
  const { now, said } = reading;
  take(
    reading,
    `(?:(${REFS})\\s+(?:is|will be|we go|i go|for)?\\s*)?(?:a\\s+)?(${ACTIVITY})\\s+(?:trip|holiday)`,
    (_, days, words) => {
      said.trip = true;
      said.doing.push(...doingOf(words!, { on: refsIn(days, now), isEveryDay: !days }));
    },
  );
  take(
    reading,
    `(${REFS})\\s+(?:(?:is|will be|we go|i go|i'm|for|with|at the|a|an|to the|we have|i have)\\s+)*(${ACTIVITY})(?:\\s+(?:day|night))?`,
    (_, days, words) => {
      said.doing.push(...doingOf(words!, { on: refsIn(days, now) }));
    },
  );
  take(
    reading,
    `(?:(${NUMBER})\\s+)?(?:times\\s+)?${NICE}(?:(?:days?|mornings?|evenings?|nights?)\\s+(?:of\\s+|for\\s+|at\\s+(?:the\\s+)?|on\\s+(?:the\\s+)?|in\\s+(?:the\\s+)?)?)?${NICE}(?:the\\s+)?(${ACTIVITY})(?:\\s+(?:days?|tour))?(?:\\s+(?:for\\s+)?(${NUMBER})\\s+days)?(?:\\s+(every\\s+day)|\\s+(${REFS}))?`,
    (_, before, words, after, everyDay, days) => {
      const count = numberOf(after) ?? numberOf(before);
      const on = refsIn(days, now);
      said.doing.push(...doingOf(words!, { on, count, isEveryDay: !!everyDay }));
    },
  );
}

/** The days to try for an event, best first: sport in the middle, a dinner on the last evening there, work from the start. */
function preferredDays(event: Event, days: number) {
  const all = Array.from({ length: days }, (_, day) => day);
  if (event === 'work') {
    return all;
  }
  const inner = all.slice(1, -1);
  const travel = days > 1 ? [0, days - 1] : [0];
  const isEvening = ['evening', 'date', 'formal'].includes(event);
  return [...(isEvening ? inner.reverse() : inner), ...travel];
}
/** What happens on which day. Days that were named come first; the rest is spread: sport in the middle, a dinner on the last evening there, work from the start. */
export function spread(
  doing: Doing[],
  trip: Pick<Trip, 'from' | 'days'>,
  before: { acts?: Occasion[]; what?: Record<number, string> } = {},
): { acts: Occasion[]; what: Record<number, string>; lost: Doing[] } {
  const acts = Array.from({ length: trip.days }, (_, day) => before.acts?.[day] ?? asStyle(null));
  const what: Record<number, string> = Object.fromEntries(
    Object.entries(before.what ?? {}).filter(([day]) => Number(day) < trip.days),
  );
  const lost: Doing[] = [];
  const put = (one: Doing, days: number[]) => {
    if (!days.length) {
      lost.push(one);
    }
    for (const day of days) {
      acts[day] = one.occ;
      what[day] = one.what;
    }
  };
  for (const one of doing) {
    if (one.on) {
      put(one, daysOf(one.on, trip));
    }
  }
  const isTravelDay = (day: number) => day === 0 || day === trip.days - 1;
  for (const one of [...doing.filter(({ n }) => n), ...doing.filter(({ all }) => all)]) {
    const free = preferredDays(one.event, trip.days).filter(day => !(day in what));
    const fillsAll = one.event === 'work' || trip.days < 3;
    if (one.all) {
      put(one, fillsAll ? free : free.filter(day => !isTravelDay(day)));
    } else {
      put(one, free.slice(0, one.n));
    }
  }
  return { acts, what, lost };
}
