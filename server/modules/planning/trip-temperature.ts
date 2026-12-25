// One figure for the weather of a whole trip: from the forecast when it reaches that far, else what those dates usually are like.

import { DAY, HOUR } from '../../../shared/logic.ts';
import { dayKey } from '../../../shared/time.ts';
import type { Trip } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { clockIn, isDaytime } from './dates.ts';
import { FORECAST_DAYS, fetchForecast, fetchPast, roundCoordinate } from './open-meteo.ts';

const YEARS_AVERAGED = 5;
/** Millimetres that make a day wet. */
const WET_DAY = 1;
/** Share of wet days that asks for a raincoat. */
const RAINY_SHARE = 0.25;

export interface TripWeather {
  temp: number;
  min: number;
  max: number;
  rain: boolean;
  kind: 'forecast' | 'usual';
}
/** Where a trip goes, when it starts and for how many days. */
type Stay = Record<'lat' | 'lon' | 'from' | 'days', number>;
type LocatedTrip = Trip & Stay;
export const hasCoordinates = (trip: Trip): trip is LocatedTrip =>
  trip.lat !== undefined && trip.lon !== undefined;

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const isRainy = (rainByDay: number[]) =>
  rainByDay.filter(rain => rain >= WET_DAY).length / Math.max(1, rainByDay.length) >= RAINY_SHARE;
const stayKey = ({ lat, lon, from, days }: Stay) =>
  [roundCoordinate(lat), roundCoordinate(lon), new Date(from).toDateString(), days].join();

/** What was shown lately, by place and dates. */
const shown = new Map<string, TripWeather>();
/** What it will be like, or what it usually is like on those dates when the forecast does not reach that far. `temp` is how a day outside feels. */
export async function tripWeather(
  dresser: Dresser | null,
  lat: number,
  lon: number,
  from: number,
  days: number,
  now = Date.now(),
): Promise<TripWeather> {
  const stay = { lat, lon, from, days };
  const weather = await lookUp(dresser, stay, now);
  shown.set(stayKey(stay), weather);
  if (shown.size > 200) {
    shown.delete(shown.keys().next().value!);
  }
  return weather;
}
const lookUp = async (dresser: Dresser | null, stay: Stay, now = Date.now()) =>
  (await forecastFor(stay, now)) ?? (await usualFor(dresser, stay, now));

/** Null when the forecast covers less than half of the days that are left. */
async function forecastFor(stay: Stay, now: number): Promise<TripWeather | null> {
  const start = Math.max(stay.from, now);
  const daysAhead = Math.floor(
    (new Date(start).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / DAY,
  );
  const daysGone = Math.max(0, Math.floor((now - stay.from) / DAY));
  const daysLeft = Math.max(1, stay.days - daysGone);
  const daysCovered = Math.min(daysLeft, FORECAST_DAYS - daysAhead);
  if (daysCovered <= 0 || daysCovered < daysLeft / 2) {
    return null;
  }
  const forecast = await fetchForecast(stay.lat, stay.lon, '', FORECAST_DAYS, now);
  const { dateOf, hourOf } = clockIn(forecast.tz);
  const firstDate = dateOf(start);
  const firstIndex = forecast.days.findIndex(day => day.date === firstDate);
  const days = firstIndex < 0 ? [] : forecast.days.slice(firstIndex, firstIndex + daysLeft);
  if (days.length < daysLeft / 2) {
    return null;
  }
  const dates = new Set(days.map(day => day.date));
  const daytime = forecast.hours.filter(
    hour => dates.has(dateOf(hour.at)) && isDaytime(hourOf(hour.at)),
  );
  return {
    temp: Math.round(mean(daytime.map(hour => hour.feels))),
    min: Math.round(Math.min(...days.map(day => day.min))),
    max: Math.round(Math.max(...days.map(day => day.max))),
    rain: isRainy(days.map(day => day.rain)),
    kind: 'forecast',
  };
}

async function usualFor(dresser: Dresser | null, stay: Stay, now: number): Promise<TripWeather> {
  const { lat, lon, days } = stay;
  const start = new Date(stay.from);
  const key = `${roundCoordinate(lat)},${roundCoordinate(lon)},${start.getMonth() + 1}-${start.getDate()},${days}`;
  const kept = dresser?.store.kv<Record<string, TripWeather & { at: number }>>('usual') ?? {};
  const known = kept[key];
  if (known && now - known.at < 60 * DAY) {
    const { at: _, ...weather } = known;
    return weather;
  }
  const past = await fetchPast(lat, lon, sameDatesInPastYears(start, days, now));
  const highs = past.temperature_2m_max;
  const lows = past.temperature_2m_min;
  if (!highs.length || !lows.length) {
    throw new Fail(
      502,
      'weather_down',
      'The weather service did not answer. Try again in a moment, or set the temperature yourself.',
    );
  }
  const feltHighs = past.apparent_temperature_max;
  const feltMeans = past.apparent_temperature_mean;
  const weather: TripWeather = {
    temp: Math.round(
      feltHighs.length && feltMeans.length
        ? (mean(feltHighs) + mean(feltMeans)) / 2
        : mean(highs) * 0.75 + mean(lows) * 0.25,
    ),
    min: Math.round(mean(lows)),
    max: Math.round(mean(highs)),
    rain: isRainy(past.precipitation_sum),
    kind: 'usual',
  };
  dresser?.store.setKv(
    'usual',
    Object.fromEntries([...Object.entries(kept).slice(-40), [key, { ...weather, at: now }]]),
  );
  return weather;
}

/** Three days either side of the dates, over the last years, so one odd storm does not decide the suitcase. */
function sameDatesInPastYears(start: Date, days: number, now: number) {
  const noonOf = (yearsBack: number, dayOffset: number) =>
    new Date(
      start.getFullYear() - yearsBack,
      start.getMonth(),
      start.getDate() + dayOffset,
      12,
    ).getTime();
  const spans: [start: string, end: string][] = [];
  for (let yearsBack = 1; spans.length < YEARS_AVERAGED; yearsBack++) {
    const end = noonOf(yearsBack, days + 2);
    if (end < now - 7 * DAY) {
      spans.push([dayKey(noonOf(yearsBack, -3)), dayKey(end)]);
    }
  }
  return spans;
}

/** A trip can be saved with numbers that were looked up here. Those are still ours, so they keep following the forecast. */
export function adopt({ store }: Dresser) {
  for (const trip of store.all('trip')) {
    if (!hasCoordinates(trip)) {
      continue;
    }
    const key = stayKey(trip);
    if (trip.weather?.key === key && !trip.weather.set) {
      continue;
    }
    const weather = shown.get(key);
    if (weather && trip.temp === weather.temp && !!trip.rain === weather.rain) {
      store.change(() =>
        store.put('trip', {
          ...trip,
          rain: weather.rain,
          weather: { ...weather, key, at: Date.now() },
        }),
      );
    }
  }
}

/** Which of the two numbers the person typed. Anything that differs from what we last filled in is theirs, and stays theirs until they clear it. */
const typedByPerson = ({ temp, rain, weather }: Trip) => ({
  temp: temp !== undefined && (!!weather?.set?.temp || temp !== weather?.temp),
  rain: rain !== undefined && (!!weather?.set?.rain || rain !== weather?.rain),
});
const tripsToFill = ({ store }: Dresser, now = Date.now()) =>
  store
    .all('trip')
    .filter(hasCoordinates)
    .filter(trip => {
      if (trip.state === 'done' || trip.from + trip.days * DAY <= now) {
        return false;
      }
      const typed = typedByPerson(trip);
      return !typed.temp || !typed.rain;
    });
const isFilled = (trip: LocatedTrip) =>
  trip.temp !== undefined && trip.rain !== undefined && trip.weather?.key === stayKey(trip);
export const needsFill = (dresser: Dresser) => tripsToFill(dresser).some(trip => !isFilled(trip));

/** Give trips a temperature. What the person set is left alone; ours is brought up to date as the dates come closer. */
export async function fillTrips(dresser: Dresser, onlyNew = false) {
  adopt(dresser);
  for (const trip of tripsToFill(dresser)) {
    if (isFilled(trip) && (onlyNew || Date.now() - trip.weather!.at < 3 * HOUR)) {
      continue;
    }
    let weather: TripWeather;
    try {
      weather = await lookUp(dresser, trip);
    } catch (error) {
      dresser.log.warn({ err: (error as Error).message }, 'trip weather');
      continue;
    }
    const tripNow = dresser.store.get('trip', trip.id);
    if (!tripNow || !hasCoordinates(tripNow) || stayKey(tripNow) !== stayKey(trip)) {
      continue; // changed while we waited
    }
    saveWeather(dresser, tripNow, weather);
  }
}

function saveWeather({ store }: Dresser, trip: LocatedTrip, weather: TripWeather) {
  const key = stayKey(trip);
  const typed = typedByPerson(trip);
  const next: Trip = {
    ...trip,
    temp: typed.temp ? trip.temp : weather.temp,
    rain: typed.rain ? trip.rain : weather.rain,
    weather: {
      ...weather,
      key,
      at: Date.now(),
      ...((typed.temp || typed.rain) && { set: typed }),
    },
  };
  const isSame =
    trip.temp === next.temp &&
    trip.rain === next.rain &&
    trip.weather?.key === key &&
    trip.weather.kind === weather.kind &&
    trip.weather.min === weather.min &&
    trip.weather.max === weather.max;
  // only wake the screens when something is different
  if (isSame) {
    store.put('trip', next);
  } else {
    store.change(() => store.put('trip', next));
  }
}
