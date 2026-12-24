// A stand-in for Open-Meteo: forecast, archive and place search, same shapes as the real one (checked against it on 22 Dec 2026).
// In a test:  const w = await startFakeWeather(); process.env.OPEN_METEO_BASE_URL = process.env.GEOCODE_BASE_URL = w.url; … await w.close();
// By hand:    node tests/fakes/weather.ts 8898
import http from 'node:http';
import type { AddressInfo } from 'node:net';

const PLACES = [
  {
    id: 1,
    name: 'Lisbon',
    latitude: 38.72509,
    longitude: -9.1498,
    country_code: 'PT',
    country: 'Portugal',
    admin1: 'Lisbon District',
    timezone: 'Europe/Lisbon',
    population: 517802,
  },
  {
    id: 2,
    name: 'Lisbon',
    latitude: 40.772,
    longitude: -80.76813,
    country_code: 'US',
    country: 'United States',
    admin1: 'Ohio',
    timezone: 'America/New_York',
    population: 2727,
  },
  {
    id: 3,
    name: 'London',
    latitude: 51.50853,
    longitude: -0.12574,
    country_code: 'GB',
    country: 'United Kingdom',
    admin1: 'England',
    timezone: 'Europe/London',
    population: 8961989,
  },
  {
    id: 4,
    name: 'Oslo',
    latitude: 59.91273,
    longitude: 10.74609,
    country_code: 'NO',
    country: 'Norway',
    admin1: 'Oslo',
    timezone: 'Europe/Oslo',
    population: 580000,
  },
  {
    id: 5,
    name: 'Berlin',
    latitude: 52.52437,
    longitude: 13.41053,
    country_code: 'DE',
    country: 'Germany',
    admin1: 'State of Berlin',
    timezone: 'Europe/Berlin',
    population: 3426354,
  },
];
export interface Sky {
  temp: number;
  feels?: number;
  rain: number;
  past: number;
  pastRain: number;
  down: boolean;
}
export async function startFakeWeather(set: Partial<Sky> = {}, port = 0) {
  const sky: Sky = { temp: 7, rain: 0, past: 15, pastRain: 0, down: false, ...set };
  const calls: string[] = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url!, 'http://x');
    const q = u.searchParams;
    calls.push(req.url!);
    const send = (c: number, b: unknown) => {
      res.writeHead(c, { 'content-type': 'application/json' });
      res.end(JSON.stringify(b));
    };
    if (sky.down) {
      return send(503, { error: true, reason: 'made to fail' });
    }
    if (u.pathname === '/v1/search') {
      const n = (q.get('name') ?? '').toLowerCase();
      const hit = PLACES.filter(p => n.length > 1 && p.name.toLowerCase().startsWith(n));
      return send(200, {
        ...(hit.length && { results: hit.slice(0, +(q.get('count') ?? 10)) }),
        generationtime_ms: 0.1,
      });
    }
    const lat = +(q.get('latitude') ?? 999);
    if (Math.abs(lat) > 90) {
      return send(400, { error: true, reason: 'Latitude must be in range of -90 to 90°.' });
    }
    const head = {
      latitude: lat,
      longitude: +q.get('longitude')!,
      generationtime_ms: 0.2,
      utc_offset_seconds: 0,
      timezone: 'UTC',
      timezone_abbreviation: 'UTC',
      elevation: 20,
    };
    const wave = (h: number) => Math.round(Math.sin(((h - 9) / 24) * 2 * Math.PI) * 30) / 10;
    if (u.pathname === '/v1/forecast') {
      if (q.get('timeformat') !== 'unixtime') {
        return send(400, { error: true, reason: 'the fake only speaks unixtime' });
      }
      const n = +(q.get('forecast_days') ?? 7);
      const t0 = new Date().setUTCHours(0, 0, 0, 0) / 1000;
      const hours = Array.from({ length: n * 24 }, (_, i) => t0 + i * 3600);
      const temp = hours.map((_, i) => sky.temp + wave(i % 24));
      const days = Array.from({ length: n }, (_, i) => t0 + i * 86400);
      const f = (sky.feels ?? sky.temp - 2) - sky.temp;
      return send(200, {
        ...head,
        current: {
          time: Math.floor(Date.now() / 1000),
          interval: 900,
          temperature_2m: sky.temp,
          apparent_temperature: sky.temp + f,
          precipitation: sky.rain,
          weather_code: sky.rain ? 61 : 3,
          wind_speed_10m: 14.4,
          relative_humidity_2m: 78,
          is_day: 1,
        },
        hourly: {
          time: hours,
          temperature_2m: temp.map((x, i) => (i === hours.length - 1 ? null : x)),
          apparent_temperature: temp.map(x => x + f),
          precipitation: hours.map(() => sky.rain),
          weather_code: hours.map((_, i) => (sky.rain ? 61 : [0, 1, 2, 3][(i >> 2) & 3])),
          wind_speed_10m: hours.map(() => 14.4),
          precipitation_probability: hours.map((_, i) => (sky.rain ? 85 : i % 24 > 14 ? 35 : 5)),
          is_day: hours.map((_, i) => +(i % 24 > 6 && i % 24 < 19)),
        },
        daily: {
          time: days,
          temperature_2m_max: days.map(() => sky.temp + 3),
          temperature_2m_min: days.map(() => sky.temp - 3),
          precipitation_sum: days.map(() => sky.rain * 24),
          weather_code: days.map((_, i) => (sky.rain ? 63 : [2, 3, 80, 1, 71, 45, 95][i % 7])),
          precipitation_probability_max: days.map((_, i) => (sky.rain ? 90 : (i * 13) % 80)),
          wind_speed_10m_max: days.map(() => 22),
          sunrise: days.map(t => t + 7 * 3600),
          sunset: days.map(t => t + 18 * 3600),
        },
      });
    }
    if (u.pathname === '/v1/archive') {
      const time: string[] = [];
      for (
        let t = Date.parse(q.get('start_date')!);
        t <= Date.parse(q.get('end_date')!);
        t += 864e5
      ) {
        time.push(new Date(t).toISOString().slice(0, 10));
      }
      if (!time.length) {
        return send(400, { error: true, reason: 'end_date before start_date' });
      }
      if (Date.parse(time.at(-1)!) > Date.now()) {
        return send(400, { error: true, reason: 'the archive has no future' });
      }
      const all = (v: number) => time.map(() => v);
      return send(200, {
        ...head,
        daily: {
          time,
          temperature_2m_max: all(sky.past + 3),
          temperature_2m_min: all(sky.past - 5),
          apparent_temperature_max: all(sky.past + 2),
          apparent_temperature_mean: all(sky.past - 2),
          precipitation_sum: all(sky.pastRain),
        },
      });
    }
    send(404, { error: true, reason: 'Not Found' });
  });
  await new Promise<void>(ok => server.listen(port, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    url,
    env: { OPEN_METEO_BASE_URL: url, GEOCODE_BASE_URL: url },
    /** change it while running */ sky,
    calls,
    close: () =>
      new Promise<void>(ok => {
        server.closeAllConnections();
        server.close(() => ok());
      }),
  };
}
if (import.meta.main) {
  const w = await startFakeWeather({}, +(process.argv[2] ?? 8898));
  console.log(`fake weather on ${w.url}`);
}
