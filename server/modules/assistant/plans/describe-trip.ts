// A trip as the model hears about it: only what is so, and what the rules changed.

import {
  after,
  basicText,
  type Fix,
  OCC,
  type Packing,
  pieces,
  skyKey,
  sweatOn,
  tripWashes,
} from '../../../../shared/logic.ts';
import { dayKey } from '../../../../shared/time.ts';
import type { Trip } from '../../../../shared/types.ts';
import { listOf } from '../../../../shared/words.ts';
import { short } from '../turn.ts';
import type { SavedTrip } from './save-trip.ts';
import { plusDays } from './trip-dates.ts';

const dayName = (day: number) => `day ${day + 1}`;

export function describeTrip({ trip, packing, fixes, state }: SavedTrip) {
  const alreadyPacked = trip.packed.filter(packed => !packed.startsWith('basic:')).length;
  return {
    id: trip.id,
    place: trip.place,
    from: dayKey(trip.from),
    to: dayKey(plusDays(trip.from, trip.days - 1)),
    days: packing.days.map(day => describeDay(trip, day)),
    ...describeWeather(trip),
    changed_by_the_rules: fixes.map(describeFix),
    worn_more_than_once: wornAgain(packing).map(item => {
      const days = packing.days.filter(day => day.outfit?.ids.includes(item.id));
      return `${item.name}: ${listOf(days.map(day => dayName(day.d)))}`;
    }),
    worn_although_not_fresh: packing.stale.map(
      ({ item, d }) => `${item.name} on ${dayName(d)}, nothing else is left`,
    ),
    wash_on_the_way: tripWashes(trip).map(dayName),
    wash_before_leaving: packing.wash.map(({ i: item, by }) => `${item.name} by ${short(by)}`),
    hand_luggage: trip.how?.bag === 'hand',
    also_packed: packing.basics.map(basicText),
    ...(trip.packed.length && { already_in_the_suitcase: alreadyPacked }),
    ...(state.items.length < 5 && {
      note: 'There are hardly any clothes in the wardrobe yet.',
    }),
  };
}

function describeDay(trip: Trip, { d: day, at, occ, outfit }: Packing['days'][number]) {
  const sky = trip.how?.sky;
  const weather = sky?.key === skyKey(trip) ? sky.days[day] : null;
  const sweat = sweatOn(trip, day);
  return {
    day: day + 1,
    date: short(at),
    what: trip.how?.what?.[day] ?? OCC[occ].label,
    ...(weather && {
      weather: `${weather.min} to ${weather.max} °C${weather.rain ? ', rain' : ''}`,
    }),
    ...(sweat && { sweat: sweat > 1 ? 'a lot' : 'some' }),
    pieces: outfit ? pieces(outfit.o).map(item => item.name) : 'nothing suitable in the wardrobe',
  };
}

function describeWeather({ weather, temp }: Trip) {
  if (!weather) {
    return temp === undefined ? { weather: 'unknown' } : {};
  }
  const kind = weather.kind === 'usual' ? 'usually' : 'forecast';
  const rain = weather.rain ? ', rain' : '';
  return {
    weather_usually_or_forecast: `${kind} ${weather.min} to ${weather.max} °C${rain}`,
  };
}

const REASONS: Record<Fix['why'], string> = {
  worn: 'needs a wash by then',
  wet: 'would still be drying',
  away: 'is not at home or not clean in time',
  left: 'was to stay at home',
  bare: 'was missing',
};
function describeFix({ d: day, why, item, to: instead }: Fix) {
  if (why === 'bare') {
    return `${dayName(day)}: ${instead!.name} was added`;
  }
  const result = instead ? `${instead.name} instead` : 'left out';
  return `${dayName(day)}: ${item!.name} ${REASONS[why]}, ${result}`;
}

/** Shoes, coats and accessories aside: nobody wonders about those. */
const wornAgain = (packing: Packing) =>
  packing.list.filter(item => packing.worn[item.id] > 1 && after(item) !== 'wardrobe');
