// Weather from Open-Meteo: free, no key. Only rounded coordinates are sent, never who is asking.

import { DAY, HOUR } from '../../../shared/logic.ts';
import type { Forecast, Sky, Trip } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { Fail } from '../../core/store.ts';

const base = (live: string) => (process.env.OPEN_METEO_BASE_URL || live).replace(/\/$/, '');
const near = (n: number) => +n.toFixed(2); // about a kilometre: plenty for weather, too coarse for an address
const down = () =>
  new Fail(
    502,
    'weather_down',
    'The weather service did not answer. The last forecast is still shown.',
  );
async function get(url: string): Promise<any> {
  let r: Response;
  try {
    r = await fetch(url, {
      signal: AbortSignal.timeout(15_000),
      headers: { accept: 'application/json', 'user-agent': 'dresser' },
    });
  } catch {
    throw down();
  }
  const j = (await r.json().catch(() => null)) as any;
  if (!r.ok || !j || j.error) {
    throw down();
  }
  return j;
}
const nums = (a: unknown): (number | null)[] =>
  Array.isArray(a) ? a.map(x => (typeof x === 'number' && Number.isFinite(x) ? x : null)) : [];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const real = (x: number | null | undefined): x is number => typeof x === 'number';
const r1 = (x: number) => Math.round(x * 10) / 10;
/** YYYY-MM-DD on the calendar of a place. */
const dateIn = (t: number, tz: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(t);

export interface Place {
  name: string;
  lat: number;
  lon: number;
  country: string;
  region?: string;
  code?: string;
}
export async function places(q: string): Promise<Place[]> {
  q = q.trim();
  if (q.length < 2) {
    return [];
  }
  const j = await get(
    `${(process.env.GEOCODE_BASE_URL || 'https://geocoding-api.open-meteo.com').replace(/\/$/, '')}/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`,
  );
  return (Array.isArray(j.results) ? j.results : [])
    .filter((x: any) => x?.name && real(x.latitude) && real(x.longitude))
    .map((x: any) => ({
      name: String(x.name),
      lat: x.latitude,
      lon: x.longitude,
      country: String(x.country ?? ''),
      ...(x.admin1 && x.admin1 !== x.name && { region: String(x.admin1) }),
      ...(x.country_code && { code: String(x.country_code) }),
    }));
}

export async function fetchForecast(
  lat: number,
  lon: number,
  place: string,
  days = 14,
  now = Date.now(),
): Promise<Forecast & { tz: string }> {
  const j = await get(
    `${base('https://api.open-meteo.com')}/v1/forecast?latitude=${near(lat)}&longitude=${near(lon)}&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,relative_humidity_2m,is_day&hourly=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,precipitation_probability,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset&timezone=auto&timeformat=unixtime&forecast_days=${days}`,
  );
  const h = j.hourly ?? {};
  const d = j.daily ?? {};
  const T = nums(h.temperature_2m);
  const F = nums(h.apparent_temperature);
  const P = nums(h.precipitation);
  const tz = typeof j.timezone === 'string' ? j.timezone : 'UTC';
  const sky = (code: unknown, chance: unknown, wind: unknown, day?: unknown): Sky => ({
    ...(real(code as number) && { code: code as number }),
    ...(real(chance as number) && { chance: Math.round(chance as number) }),
    ...(real(wind as number) && { wind: Math.round(wind as number) }),
    ...(day === 0 && { night: true }),
  });
  const hc = nums(h.weather_code);
  const hp = nums(h.precipitation_probability);
  const hw = nums(h.wind_speed_10m);
  const hd = nums(h.is_day);
  const dc = nums(d.weather_code);
  const dp = nums(d.precipitation_probability_max);
  const dw = nums(d.wind_speed_10m_max);
  const dawn = nums(d.sunrise);
  const dusk = nums(d.sunset);
  // the far end of the forecast can hold empty hours
  const hours = nums(h.time).flatMap((t, i) =>
    real(t) && real(T[i])
      ? [
          {
            at: t * 1000,
            temp: T[i],
            feels: F[i] ?? T[i],
            rain: P[i] ?? 0,
            ...sky(hc[i], hp[i], hw[i], hd[i]),
          },
        ]
      : [],
  );
  if (!hours.length) {
    throw down();
  }
  const hi = nums(d.temperature_2m_max);
  const lo = nums(d.temperature_2m_min);
  const wet = nums(d.precipitation_sum);
  const hour = hours.findLast(x => x.at <= now) ?? hours[0];
  const c = j.current ?? {};
  return {
    place,
    fetched: now,
    tz,
    hours,
    now: {
      temp: r1(c.temperature_2m ?? hour.temp),
      feels: r1(c.apparent_temperature ?? hour.feels),
      rain: (c.precipitation ?? 0) >= 0.1 || hour.rain >= 0.3,
      ...sky(c.weather_code ?? hour.code, hour.chance, c.wind_speed_10m ?? hour.wind, c.is_day),
      ...(real(c.relative_humidity_2m) && { humidity: Math.round(c.relative_humidity_2m) }),
    },
    days: nums(d.time).flatMap((t, i) =>
      real(t) && real(hi[i]) && real(lo[i])
        ? [
            {
              date: dateIn(t * 1000, tz),
              min: lo[i],
              max: hi[i],
              rain: wet[i] ?? 0,
              ...sky(dc[i], dp[i], dw[i]),
              ...(real(dawn[i]) && { sunrise: dawn[i]! * 1000 }),
              ...(real(dusk[i]) && { sunset: dusk[i]! * 1000 }),
            },
          ]
        : [],
    ),
  };
}

/** Fetch the forecast for home. Keeps the last good one when the service is down, but never the weather of another town. */
export async function refreshWeather(r: Dresser) {
  const { store } = r;
  const p = store.settings().place;
  const key = p ? `${near(p.lat)},${near(p.lon)}` : '';
  if (store.kv('forecast') && store.kv('forecast:for') !== key) {
    store.change(() => {
      store.setKv('forecast', null);
      store.setKv('forecast:for', null);
    });
  }
  if (!p) {
    return mark(r, 'weather', 'off', 'Choose where you live in Settings.');
  }
  try {
    const { tz: _, ...f } = await fetchForecast(p.lat, p.lon, p.name);
    const q = store.settings().place;
    if (!q || `${near(q.lat)},${near(q.lon)}` !== key) {
      return; // moved while waiting, another refresh is on its way
    }
    store.change(() => {
      store.setKv('forecast', f);
      store.setKv('forecast:for', key);
    });
    mark(r, 'weather', 'on', p.name);
  } catch (e) {
    mark(r, 'weather', 'error', (e as Error).message);
    throw e;
  }
}

/* ---------- trips ---------- */
const told = new Map<string, TripWeather>(); // what was shown lately, by place and dates
export interface TripWeather {
  temp: number;
  min: number;
  max: number;
  rain: boolean;
  kind: 'forecast' | 'usual';
}
const REACH = 16;
const YEARS = 5;
const WET = 1;
const SHARE = 0.25; // days ahead, years averaged, mm that make a day wet, share of wet days that asks for a raincoat
/** What it will be like, or what it usually is like on those dates when the forecast does not reach that far. `temp` is how a day outside feels. */
export async function tripWeather(
  r: Dresser | null,
  lat: number,
  lon: number,
  from: number,
  days: number,
  now = Date.now(),
): Promise<TripWeather> {
  const w = await look(r, lat, lon, from, days, now);
  told.set(keyOf(lat, lon, from, days), w);
  if (told.size > 200) {
    told.delete(told.keys().next().value!);
  }
  return w;
}
async function look(
  r: Dresser | null,
  lat: number,
  lon: number,
  from: number,
  days: number,
  now = Date.now(),
): Promise<TripWeather> {
  const first = Math.max(from, now);
  const ahead = Math.floor(
    (new Date(first).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / DAY,
  );
  const left = Math.max(1, days - Math.max(0, Math.floor((now - from) / DAY)));
  const covered = Math.min(left, REACH - ahead);
  if (covered >= left / 2 && covered > 0) {
    const f = await fetchForecast(lat, lon, '', REACH, now);
    const start = dateIn(first, f.tz);
    const i = f.days.findIndex(d => d.date === start);
    const span = i < 0 ? [] : f.days.slice(i, i + left);
    if (span.length >= left / 2) {
      const set = new Set(span.map(d => d.date));
      const clock = new Intl.DateTimeFormat('en-GB', {
        timeZone: f.tz,
        hour: '2-digit',
        hourCycle: 'h23',
      });
      const day = f.hours.filter(
        h => set.has(dateIn(h.at, f.tz)) && +clock.format(h.at) >= 9 && +clock.format(h.at) <= 21,
      );
      return {
        temp: Math.round(mean(day.map(h => h.feels))),
        min: Math.round(Math.min(...span.map(d => d.min))),
        max: Math.round(Math.max(...span.map(d => d.max))),
        rain: span.filter(d => d.rain >= WET).length / span.length >= SHARE,
        kind: 'forecast',
      };
    }
  }
  const d0 = new Date(from);
  const key = `${near(lat)},${near(lon)},${d0.getMonth() + 1}-${d0.getDate()},${days}`;
  const had = r?.store.kv<Record<string, TripWeather & { at: number }>>('usual') ?? {};
  const hit = had[key];
  if (hit && now - hit.at < 60 * DAY) {
    const { at: _, ...w } = hit;
    return w;
  }
  // three days either side of the dates, over the last years, so one odd storm does not decide the suitcase
  const iso = (t: number) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const back = (y: number, plus: number) =>
    new Date(d0.getFullYear() - y, d0.getMonth(), d0.getDate() + plus, 12).getTime();
  const spans: [string, string][] = [];
  for (let y = 1; spans.length < YEARS; y++) {
    const end = back(y, days + 2);
    if (end < now - 7 * DAY) {
      spans.push([iso(back(y, -3)), iso(end)]);
    }
  }
  const all = (
    await Promise.allSettled(
      spans.map(([a, b]) =>
        get(
          `${base('https://archive-api.open-meteo.com')}/v1/archive?latitude=${near(lat)}&longitude=${near(lon)}&start_date=${a}&end_date=${b}&daily=temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_mean,precipitation_sum&timezone=auto`,
        ),
      ),
    )
  ).flatMap(x => (x.status === 'fulfilled' ? [x.value.daily ?? {}] : []));
  const col = (k: string) => all.flatMap(d => nums(d[k])).filter(real);
  const hi = col('temperature_2m_max');
  const lo = col('temperature_2m_min');
  const wet = col('precipitation_sum');
  if (!hi.length || !lo.length) {
    throw new Fail(
      502,
      'weather_down',
      'The weather service did not answer. Try again in a moment, or set the temperature yourself.',
    );
  }
  const fh = col('apparent_temperature_max');
  const fm = col('apparent_temperature_mean');
  const w: TripWeather = {
    temp: Math.round(
      fh.length && fm.length ? (mean(fh) + mean(fm)) / 2 : mean(hi) * 0.75 + mean(lo) * 0.25,
    ),
    min: Math.round(mean(lo)),
    max: Math.round(mean(hi)),
    rain: wet.filter(x => x >= WET).length / Math.max(1, wet.length) >= SHARE,
    kind: 'usual',
  };
  r?.store.setKv(
    'usual',
    Object.fromEntries([...Object.entries(had).slice(-40), [key, { ...w, at: now }]]),
  );
  return w;
}
const keyOf = (lat: number, lon: number, from: number, days: number) =>
  [near(lat), near(lon), new Date(from).toDateString(), days].join();
const tripKey = (t: Trip) => keyOf(t.lat!, t.lon!, t.from, t.days);
/** The trip form shows our numbers and sends them back with the trip. Those are still ours, so they keep following the forecast. */
export function adopt(r: Dresser) {
  for (const t of r.store.all('trip')) {
    if (
      t.lat === undefined ||
      t.lon === undefined ||
      (t.weather?.key === tripKey(t) && !t.weather.set)
    ) {
      continue;
    }
    const w = told.get(tripKey(t));
    if (w && t.temp === w.temp && !!t.rain === w.rain) {
      r.store.change(() =>
        r.store.put('trip', {
          ...t,
          rain: w.rain,
          weather: { ...w, key: tripKey(t), at: Date.now() },
        }),
      );
    }
  }
}
/** Which of the two numbers the person typed. Anything that differs from what we last filled in is theirs, and stays theirs until they clear it. */
const typed = (t: Trip) => ({
  temp: t.temp !== undefined && (!!t.weather?.set?.temp || t.temp !== t.weather?.temp),
  rain: t.rain !== undefined && (!!t.weather?.set?.rain || t.rain !== t.weather?.rain),
});
const toFill = (r: Dresser, now = Date.now()) =>
  r.store.all('trip').filter(t => {
    if (
      t.lat === undefined ||
      t.lon === undefined ||
      t.state === 'done' ||
      t.from + t.days * DAY <= now
    ) {
      return false;
    }
    const y = typed(t);
    return !y.temp || !y.rain;
  });
/** Give trips a temperature. What the person set is left alone; ours is brought up to date as the dates come closer. */
export async function fillTrips(r: Dresser, onlyNew = false) {
  adopt(r);
  for (const t of toFill(r)) {
    const key = tripKey(t);
    if (fresh(t) && (onlyNew || Date.now() - t.weather!.at < 3 * HOUR)) {
      continue;
    }
    let w: TripWeather;
    try {
      w = await look(r, t.lat!, t.lon!, t.from, t.days);
    } catch (e) {
      r.log.warn({ err: (e as Error).message }, 'trip weather');
      continue;
    }
    const n = r.store.get('trip', t.id);
    if (!n || n.lat === undefined || n.lon === undefined || tripKey(n) !== key) {
      continue; // changed while we waited
    }
    const y = typed(n);
    const next: Trip = {
      ...n,
      temp: y.temp ? n.temp : w.temp,
      rain: y.rain ? n.rain : w.rain,
      weather: { ...w, key, at: Date.now(), ...((y.temp || y.rain) && { set: y }) },
    };
    const same =
      n.temp === next.temp &&
      n.rain === next.rain &&
      n.weather?.key === key &&
      n.weather.kind === w.kind &&
      n.weather.min === w.min &&
      n.weather.max === w.max;
    same ? r.store.put('trip', next) : r.store.change(() => r.store.put('trip', next)); // only wake the screens when something is different
  }
}
const fresh = (t: Trip) =>
  t.temp !== undefined && t.rain !== undefined && t.weather?.key === tripKey(t);
export const needsFill = (r: Dresser) => toFill(r).some(t => !fresh(t));
