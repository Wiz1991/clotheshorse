// Making and changing a trip from what the rules read in a sentence.

import { spread } from '../../../../shared/language/activities.ts';
import { daysOf, endOf } from '../../../../shared/language/dates.ts';
import { meant } from '../../../../shared/language/left-out.ts';
import { type Said } from '../../../../shared/language/said.ts';
import { asStyle } from '../../../../shared/logic.ts';
import type { Item, Trip, TripHow } from '../../../../shared/types.ts';
import { list, quote, state, type Turn, wd } from '../turn.ts';
import { remarks } from './remarks.ts';
import { saveTrip, type TripChange } from './save-trip.ts';
import { daysBetween, plusDays } from './trip-dates.ts';

type Dates = Pick<Trip, 'from' | 'days'>;
/** A place without coordinates gets no weather. */
type Destination = { name: string; lat?: number; lon?: number };

export async function makeTrip(
  turn: Turn,
  place: Destination,
  dates: Dates,
  said: Said,
): Promise<string> {
  const { acts, what, lost } = spread(said.doing, dates);
  const details = detailsOf(said, dates, state(turn).items);
  turn.step(
    place.lat === undefined ? `Packing for ${place.name}` : `Checking the weather in ${place.name}`,
  );
  const { trip, packing } = await saveTrip(turn.r, {
    place: place.name,
    lat: place.lat,
    lon: place.lon,
    ...dates,
    acts,
    how: { ...details.how, what },
    temp: said.temp,
    rain: said.rain,
  });
  turn.card({ kind: 'trip', id: trip.id });
  const doing = sayDoing(trip);
  return join([
    doing ? `${doing}.` : 'Packed.',
    trip.temp === undefined ? 'No weather for it yet.' : '',
    ...remarks(packing),
    quote([...said.rest, ...details.lost, ...lost.map(one => one.what)]),
  ]);
}

export async function changeTrip(turn: Turn, trip: Trip, said: Said): Promise<{ text: string }> {
  const dates = datesAfter(trip, said);
  const details = detailsOf(said, dates, state(turn).items, trip.how);
  const spreadOut = spread(said.doing, dates, { acts: trip.acts, what: trip.how?.what });
  const picks: NonNullable<TripChange['picks']> = {};
  spreadOut.acts.forEach((style, day) => {
    if (style !== (trip.acts[day] ?? asStyle(null))) {
      picks[day] = null;
    }
  });
  turn.step(`Packing for ${trip.place}`);
  const isPacking = trip.packed.length > 0;
  const saved = await saveTrip(turn.r, {
    id: trip.id,
    ...dates,
    acts: spreadOut.acts,
    how: { ...details.how, what: spreadOut.what },
    temp: said.temp,
    rain: said.rain,
    picks,
    fresh: !isPacking && (!!said.another || details.how.bag === 'hand'),
  });
  turn.card({ kind: 'trip', id: trip.id });
  const done = sayDone(saved.trip, said, details.lost);
  const notUnderstood = [
    ...said.rest,
    ...(said.place ? [said.place] : []),
    ...details.lost,
    ...spreadOut.lost.map(one => one.what),
  ];
  return {
    text: join([
      done.length ? `${done.join('. ')}.` : 'Changed.',
      said.another && isPacking ? 'The suitcase is already being packed, so the outfits stay.' : '',
      ...remarks(saved.packing),
      quote(notUnderstood),
    ]),
  };
}
const join = (sentences: string[]) => sentences.filter(Boolean).join(' ');

/** A new first day keeps the hour they leave, and the last day unless something is said about that. */
function datesAfter(trip: Trip, said: Said): Dates {
  const from = said.from ?? trip.from;
  const daysLater = said.from ? daysBetween(trip.from, from) : 0;
  const days =
    said.days ??
    (said.until ? endOf(said.until, from) : undefined) ??
    trip.days + (said.longer ?? 0) - daysLater;
  const before = new Date(trip.from);
  return {
    from: said.from ? new Date(from).setHours(before.getHours(), before.getMinutes(), 0, 0) : from,
    days: Math.max(1, days),
  };
}

/* ---------- what was said about the trip ---------- */
/** The parts of a sentence that say how a trip is, in the terms of the trip. `lost` could not be matched to anything. */
function detailsOf(said: Said, dates: Dates, items: Item[], before: TripHow = {}) {
  const lost: string[] = [];
  const how: Partial<Omit<TripHow, 'sky'>> = {};
  if (said.sweat.length) {
    how.sweat = sweatAfter(said.sweat, dates, before.sweat, lost);
  }
  const wash = washDaysAfter(said.wash, dates, before.wash, lost);
  if (wash) {
    how.wash = wash;
  }
  if (said.bag) {
    how.bag = said.bag === 'hand' ? 'hand' : undefined;
  }
  const notPacked = said.not.flatMap(words => {
    const found = meant(words, items);
    if (!found.length) {
      lost.push(words);
    }
    return found;
  });
  if (notPacked.length) {
    how.not = [...new Set([...(before.not ?? []), ...notPacked])];
  }
  return { how, lost };
}
function sweatAfter(
  said: Said['sweat'],
  dates: Dates,
  before: TripHow['sweat'],
  lost: string[],
): TripHow['sweat'] {
  const sweat = { ...before };
  const everyDay = Array.from({ length: dates.days }, (_, day) => day);
  for (const { on, much } of said) {
    const days = on ? daysOf(on, dates) : everyDay;
    if (!days.length) {
      lost.push('that day');
    }
    for (const day of days) {
      sweat[day] = much;
    }
  }
  return sweat;
}
/** Nothing when it stays as it was. */
function washDaysAfter(
  said: Said['wash'],
  dates: Dates,
  before: number[] = [],
  lost: string[],
): number[] | undefined {
  const lastDay = dates.days - 1;
  if (!said) {
    return undefined;
  }
  if (said === 'never') {
    return [];
  }
  if (said === 'once') {
    return dates.days > 2 ? [Math.floor(lastDay / 2)] : undefined;
  }
  // washing on the last evening is of no use on the trip
  const days = daysOf(said, dates).filter(day => day < lastDay);
  if (!days.length) {
    lost.push('washing that day');
    return undefined;
  }
  return [...new Set([...before, ...days])].sort((one, other) => one - other);
}

/* ---------- saying what was done ---------- */
function sayDone(trip: Trip, said: Said, lost: string[]): string[] {
  const leftOut = said.not.filter(words => !lost.includes(words));
  const washDays = trip.how?.wash ?? [];
  const done: string[] = [];
  if (said.doing.length) {
    done.push(sayDoing(trip));
  }
  if (said.not.length > lost.length) {
    done.push(`Without ${list(leftOut)}`);
  }
  if (said.wash && said.wash !== 'never' && washDays.length) {
    done.push(`Washing on ${list(washDays.map(day => weekday(trip, day)))}`);
  }
  if (said.sweat.length) {
    done.push('Fresh clothes after sweaty days');
  }
  if (said.bag && trip.how?.bag === 'hand') {
    done.push('Hand luggage');
  }
  return done.filter(Boolean);
}
/** "Hiking Mon and Tue and dinner Wed" */
function sayDoing(trip: Trip): string {
  const daysByName = new Map<string, number[]>();
  for (const [day, name] of Object.entries(trip.how?.what ?? {})) {
    daysByName.set(name, [...(daysByName.get(name) ?? []), +day]);
  }
  return list(
    [...daysByName].map(([name, days], index) => {
      const isEveryDay = days.length === trip.days && trip.days > 1;
      const when = isEveryDay ? 'every day' : list(days.map(day => weekday(trip, day)));
      return `${index ? name.toLowerCase() : name} ${when}`;
    }),
  );
}
const weekday = (trip: Trip, day: number) => wd(plusDays(trip.from, day));
