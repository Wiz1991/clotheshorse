// The weather service, Open-Meteo: free, no key. Only rounded coordinates are sent, never who is asking.

import type { Forecast, Hour, Sky } from '../../../shared/types.ts';
import { Fail } from '../../core/store.ts';
import { clockIn } from './dates.ts';

/** Days ahead that a forecast can cover. */
export const FORECAST_DAYS = 16;

/** Values by name, each a list with one entry for every hour or day. */
type Columns = Record<string, unknown>;
interface ForecastAnswer {
  timezone?: unknown;
  current?: Record<string, number | undefined>;
  hourly?: Columns;
  daily?: Columns;
}
interface FoundPlace {
  name?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  country?: unknown;
  country_code?: unknown;
  admin1?: unknown;
}

const withoutSlash = (address: string) => address.replace(/\/$/, '');
const weatherAddress = (live: string) => withoutSlash(process.env.OPEN_METEO_BASE_URL || live);
const forecastAddress = () => `${weatherAddress('https://api.open-meteo.com')}/v1/forecast`;
/** About a kilometre: plenty for weather, too coarse for an address. */
export const roundCoordinate = (degrees: number) => +degrees.toFixed(2);
const coordinates = (lat: number, lon: number) =>
  `latitude=${roundCoordinate(lat)}&longitude=${roundCoordinate(lon)}`;

const weatherDown = () =>
  new Fail(
    502,
    'weather_down',
    'The weather service did not answer. The last forecast is still shown.',
  );
async function getJson<T>(url: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(15_000),
      headers: { accept: 'application/json', 'user-agent': 'dresser' },
    });
  } catch {
    throw weatherDown();
  }
  const answer = (await response.json().catch(() => null)) as (T & { error?: unknown }) | null;
  if (!response.ok || !answer || answer.error) {
    throw weatherDown();
  }
  return answer;
}

const isNumber = (value: unknown): value is number => typeof value === 'number';
const numbersIn = (column: unknown): (number | null)[] =>
  Array.isArray(column) ? column.map(value => (Number.isFinite(value) ? value : null)) : [];
const roundToTenth = (value: number) => Math.round(value * 10) / 10;

export interface Place {
  name: string;
  lat: number;
  lon: number;
  country: string;
  region?: string;
  code?: string;
}
export async function places(query: string): Promise<Place[]> {
  const name = query.trim();
  if (name.length < 2) {
    return [];
  }
  const base = withoutSlash(process.env.GEOCODE_BASE_URL || 'https://geocoding-api.open-meteo.com');
  const answer = await getJson<{ results?: unknown }>(
    `${base}/v1/search?name=${encodeURIComponent(name)}&count=8&language=en&format=json`,
  );
  const found: FoundPlace[] = Array.isArray(answer.results) ? answer.results : [];
  return found.flatMap(place => {
    if (!place?.name || !isNumber(place.latitude) || !isNumber(place.longitude)) {
      return [];
    }
    return [
      {
        name: String(place.name),
        lat: place.latitude,
        lon: place.longitude,
        country: String(place.country ?? ''),
        ...(!!place.admin1 && place.admin1 !== place.name && { region: String(place.admin1) }),
        ...(!!place.country_code && { code: String(place.country_code) }),
      },
    ];
  });
}

/** Only how warm it is there now. */
export async function temperatureAt({ lat, lon }: Pick<Place, 'lat' | 'lon'>) {
  const { current } = await getJson<ForecastAnswer>(
    `${forecastAddress()}?${coordinates(lat, lon)}&current=temperature_2m`,
  );
  return current?.temperature_2m;
}

const CURRENT = [
  'temperature_2m',
  'apparent_temperature',
  'precipitation',
  'weather_code',
  'wind_speed_10m',
  'relative_humidity_2m',
  'is_day',
].join();
const HOURLY = [
  'temperature_2m',
  'apparent_temperature',
  'precipitation',
  'weather_code',
  'wind_speed_10m',
  'precipitation_probability',
  'is_day',
].join();
const DAILY = [
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_sum',
  'weather_code',
  'precipitation_probability_max',
  'wind_speed_10m_max',
  'sunrise',
  'sunset',
].join();

export async function fetchForecast(
  lat: number,
  lon: number,
  place: string,
  days = 14,
  now = Date.now(),
): Promise<Forecast & { tz: string }> {
  const answer = await getJson<ForecastAnswer>(
    `${forecastAddress()}?${coordinates(lat, lon)}&current=${CURRENT}&hourly=${HOURLY}&daily=${DAILY}&timezone=auto&timeformat=unixtime&forecast_days=${days}`,
  );
  const tz = typeof answer.timezone === 'string' ? answer.timezone : 'UTC';
  const hours = readHours(answer.hourly ?? {});
  if (!hours.length) {
    throw weatherDown();
  }
  const thisHour = hours.findLast(hour => hour.at <= now) ?? hours[0];
  return {
    place,
    fetched: now,
    tz,
    hours,
    now: readNow(answer.current ?? {}, thisHour),
    days: readDays(answer.daily ?? {}, tz),
  };
}

const skyOf = (code: unknown, chance: unknown, wind: unknown, isDay?: unknown): Sky => ({
  ...(isNumber(code) && { code }),
  ...(isNumber(chance) && { chance: Math.round(chance) }),
  ...(isNumber(wind) && { wind: Math.round(wind) }),
  ...(isDay === 0 && { night: true }),
});

function readHours(hourly: Columns): Hour[] {
  const temperatures = numbersIn(hourly.temperature_2m);
  const feels = numbersIn(hourly.apparent_temperature);
  const rain = numbersIn(hourly.precipitation);
  const codes = numbersIn(hourly.weather_code);
  const chances = numbersIn(hourly.precipitation_probability);
  const winds = numbersIn(hourly.wind_speed_10m);
  const isDay = numbersIn(hourly.is_day);
  return numbersIn(hourly.time).flatMap((time, i) => {
    const temp = temperatures[i];
    // the far end of the forecast can hold empty hours
    if (!isNumber(time) || !isNumber(temp)) {
      return [];
    }
    return [
      {
        at: time * 1000,
        temp,
        feels: feels[i] ?? temp,
        rain: rain[i] ?? 0,
        ...skyOf(codes[i], chances[i], winds[i], isDay[i]),
      },
    ];
  });
}

function readNow(current: NonNullable<ForecastAnswer['current']>, thisHour: Hour): Forecast['now'] {
  const humidity = current.relative_humidity_2m;
  return {
    temp: roundToTenth(current.temperature_2m ?? thisHour.temp),
    feels: roundToTenth(current.apparent_temperature ?? thisHour.feels),
    rain: (current.precipitation ?? 0) >= 0.1 || thisHour.rain >= 0.3,
    ...skyOf(
      current.weather_code ?? thisHour.code,
      thisHour.chance,
      current.wind_speed_10m ?? thisHour.wind,
      current.is_day,
    ),
    ...(isNumber(humidity) && { humidity: Math.round(humidity) }),
  };
}

function readDays(daily: Columns, timeZone: string): Forecast['days'] {
  const { dateOf } = clockIn(timeZone);
  const highs = numbersIn(daily.temperature_2m_max);
  const lows = numbersIn(daily.temperature_2m_min);
  const rain = numbersIn(daily.precipitation_sum);
  const codes = numbersIn(daily.weather_code);
  const chances = numbersIn(daily.precipitation_probability_max);
  const winds = numbersIn(daily.wind_speed_10m_max);
  const sunrises = numbersIn(daily.sunrise);
  const sunsets = numbersIn(daily.sunset);
  return numbersIn(daily.time).flatMap((time, i) => {
    const max = highs[i];
    const min = lows[i];
    if (!isNumber(time) || !isNumber(max) || !isNumber(min)) {
      return [];
    }
    const sunrise = sunrises[i];
    const sunset = sunsets[i];
    return [
      {
        date: dateOf(time * 1000),
        min,
        max,
        rain: rain[i] ?? 0,
        ...skyOf(codes[i], chances[i], winds[i]),
        ...(isNumber(sunrise) && { sunrise: sunrise * 1000 }),
        ...(isNumber(sunset) && { sunset: sunset * 1000 }),
      },
    ];
  });
}

const PAST = [
  'temperature_2m_max',
  'temperature_2m_min',
  'apparent_temperature_max',
  'apparent_temperature_mean',
  'precipitation_sum',
] as const;
type PastWeather = Record<(typeof PAST)[number], number[]>;
/** What was measured in several spans of dates (YYYY-MM-DD), put together. A span that cannot be had is left out. */
export async function fetchPast(
  lat: number,
  lon: number,
  spans: [start: string, end: string][],
): Promise<PastWeather> {
  const answers = await Promise.allSettled(
    spans.map(([start, end]) =>
      getJson<{ daily?: Columns }>(
        `${weatherAddress('https://archive-api.open-meteo.com')}/v1/archive?${coordinates(lat, lon)}&start_date=${start}&end_date=${end}&daily=${PAST.join()}&timezone=auto`,
      ),
    ),
  );
  const measured = answers.flatMap(answer =>
    answer.status === 'fulfilled' ? [answer.value.daily ?? {}] : [],
  );
  const valuesOf = (name: string) =>
    measured.flatMap(daily => numbersIn(daily[name])).filter(isNumber);
  return Object.fromEntries(PAST.map(name => [name, valuesOf(name)])) as PastWeather;
}
