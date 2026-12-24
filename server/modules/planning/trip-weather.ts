// The weather of a trip day by day, where the forecast reaches that far. The one figure for the whole trip comes from weather.ts.

import { DAY, HOUR, skyKey } from '../../../shared/logic.ts';
import type { Trip, TripSky } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { fetchForecast } from './weather.ts';

const REACH = 16;
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
/** One entry for each day, null where nothing is known. Empty when all of it is too far away. */
export async function daily(
  lat: number,
  lon: number,
  from: number,
  days: number,
  now = Date.now(),
): Promise<(TripSky | null)[]> {
  if (from - now > (REACH - 1) * DAY || from + days * DAY < now) {
    return [];
  }
  const f = await fetchForecast(lat, lon, '', REACH, now);
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: f.tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: f.tz,
    hour: '2-digit',
    hourCycle: 'h23',
  });
  const feels = new Map<string, number[]>();
  for (const h of f.hours) {
    const c = +clock.format(h.at);
    if (c < 9 || c > 21) {
      continue;
    }
    const k = day.format(h.at);
    (feels.get(k) ?? feels.set(k, []).get(k)!).push(h.feels);
  }
  return Array.from({ length: days }, (_, d) => {
    const date = iso(from + d * DAY);
    const x = f.days.find(y => y.date === date);
    const h = feels.get(date);
    if (!x || !h?.length) {
      return null;
    }
    const { date: _d, min, max, rain, sunrise: _a, sunset: _b, ...sky } = x;
    return {
      ...sky,
      temp: Math.round(h.reduce((a, b) => a + b, 0) / h.length),
      min: Math.round(min),
      max: Math.round(max),
      rain: rain >= 1,
    };
  });
}
const wants = (t: Trip, now: number) =>
  t.lat !== undefined &&
  t.lon !== undefined &&
  t.state !== 'done' &&
  t.from + t.days * DAY > now &&
  t.from - now < (REACH - 1) * DAY;
/** Looks again for the trips that are close enough. `onlyNew`: leave alone what is there already. */
export async function fillSky(r: Dresser, onlyNew = false, now = Date.now()) {
  for (const t of r.store.all('trip')) {
    const key = skyKey(t);
    const had = t.how?.sky;
    if (!wants(t, now) || (had?.key === key && (onlyNew || now - had.at < 3 * HOUR))) {
      continue;
    }
    let days: (TripSky | null)[];
    try {
      days = await daily(t.lat!, t.lon!, t.from, t.days, now);
    } catch (e) {
      r.log.warn({ err: (e as Error).message }, 'trip weather');
      continue;
    }
    const n = r.store.get('trip', t.id);
    if (!n || skyKey(n) !== key || !days.some(Boolean)) {
      continue;
    }
    const next: Trip = { ...n, how: { ...n.how, sky: { key, at: now, days } } };
    had?.key === key && JSON.stringify(had.days) === JSON.stringify(days)
      ? r.store.put('trip', next)
      : r.store.change(() => r.store.put('trip', next));
  }
}
