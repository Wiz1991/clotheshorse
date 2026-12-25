// The forecast for home and for trips, against the stand-in for Open-Meteo.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tripWeather } from '../../../server/modules/planning/trip-temperature.ts';
import type { Trip } from '../../../shared/types.ts';
import { startFakeWeather } from '../../fakes/weather.ts';
import { december, setClock } from '../../fixtures/december.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { NOW } from '../../fixtures/wardrobe.ts';

const LONDON = { name: 'London', lat: 51.5085, lon: -0.1257 };
const OSLO = { name: 'Oslo', lat: 59.91, lon: 10.75 };

let dresser: TestDresser;
let weather: Awaited<ReturnType<typeof startFakeWeather>>;

beforeEach(async () => {
  setClock(NOW);
  weather = await startFakeWeather({ temp: 7, rain: 0, past: 15, pastRain: 0 });
  withEnv(weather.env);
  dresser = await startDresser({ modules: ['planner'] });
});
afterEach(async () => {
  await dresser.close();
  await weather.close();
});

describe('the forecast for home', () => {
  const liveIn = async (place: typeof LONDON) => {
    await dresser.patch('/api/settings', { place });
    await dresser.jobsDone();
  };

  it('covers 14 days once a place is chosen', async () => {
    await liveIn(LONDON);

    const { forecast } = await dresser.state();
    expect(forecast).toMatchObject({ place: 'London', now: { temp: 7, feels: 5, rain: false } });
    expect(forecast!.days).toHaveLength(14);
    expect(forecast!.days[0]).toMatchObject({ date: '2026-12-22', min: 4, max: 10, rain: 0 });
    expect(forecast!.hours, 'without the empty hour at the end').toHaveLength(14 * 24 - 1);
    expect(forecast!.hours[0].at, 'in milliseconds').toBeGreaterThan(1e12);
  });

  it('is asked for with rounded coordinates, not a home address', async () => {
    await liveIn(LONDON);

    expect(weather.calls[0]).toContain('latitude=51.51&longitude=-0.13');
  });

  it('stays when the service fails, and Settings says so', async () => {
    await liveIn(LONDON);
    weather.sky.down = true;

    await dresser.post('/api/weather/refresh');
    await dresser.jobsDone();

    const { forecast, integrations } = await dresser.state();
    expect(forecast!.place).toBe('London');
    expect(integrations.find(one => one.id === 'weather')!.state).toBe('error');
  });

  it('goes after a move, because the weather of another town is worse than none', async () => {
    await liveIn(LONDON);
    weather.sky.down = true;

    await liveIn(OSLO);

    expect((await dresser.state()).forecast).toBeNull();
  });
});

describe('places', () => {
  const find = async (name: string) => (await dresser.get(`/api/places?q=${name}`)).body.data;

  it('are found by the start of their name', async () => {
    const found = await find('lis');

    expect(found).toHaveLength(2);
    expect(found[0]).toMatchObject({
      name: 'Lisbon',
      country: 'Portugal',
      lat: 38.72509,
      lon: -9.1498,
    });
  });

  it('are not looked for with a single letter', async () => {
    expect(await find('x')).toEqual([]);
  });
});

describe('the weather of a trip', () => {
  const addTrip = (trip: Partial<Trip>) => dresser.post('/api/trips', trip);
  const tripTo = async (place: string) =>
    (await dresser.state()).trips.find(trip => trip.place === place)!;
  const refreshTrips = async () => {
    dresser.server.jobs.add('weather');
    await dresser.jobsDone();
  };
  const toLisbon = { place: 'Lisbon', lat: 38.72, lon: -9.14, from: december(28, 8), days: 4 };

  it('is filled in for a trip with a known place, and only there', async () => {
    weather.sky.rain = 0.2;
    await addTrip(toLisbon);
    await addTrip({ place: 'Nowhere', from: december(28, 8), days: 3 });

    await refreshTrips();

    expect(await tripTo('Lisbon')).toMatchObject({
      temp: 7,
      rain: true,
      weather: { kind: 'forecast' },
    });
    expect((await tripTo('Nowhere')).temp).toBeUndefined();
  });

  it('follows the forecast as the dates come closer', async () => {
    await addTrip(toLisbon);
    await refreshTrips();

    weather.sky.temp = 12;
    setClock(december(22, 16));
    await refreshTrips();

    expect((await tripTo('Lisbon')).temp).toBe(12);
  });

  it('never replaces a temperature that came with the trip', async () => {
    await addTrip({
      place: 'Oslo',
      lat: 59.9,
      lon: 10.7,
      from: december(28, 8),
      days: 3,
      temp: -5,
    });

    await refreshTrips();
    expect((await tripTo('Oslo')).temp).toBe(-5);

    weather.sky.temp = 9;
    setClock(december(22, 21));
    await refreshTrips();
    expect((await tripTo('Oslo')).temp).toBe(-5);
  });

  it('never replaces a temperature the person typed over ours', async () => {
    await addTrip(toLisbon);
    await refreshTrips();
    await dresser.patch('/api/trips/' + (await tripTo('Lisbon')).id, { temp: 20 });

    weather.sky.temp = 9;
    setClock(december(22, 21));
    await refreshTrips();

    expect((await tripTo('Lisbon')).temp).toBe(20);
  });

  it('keeps following the forecast when a trip is saved with the numbers that were looked up', async () => {
    const found = await tripWeather(null, 52.52, 13.41, december(27, 8), 2);
    await addTrip({
      place: 'Berlin',
      lat: 52.52,
      lon: 13.41,
      from: december(27, 8),
      days: 2,
      temp: found.temp,
      rain: found.rain,
    });
    await refreshTrips();

    weather.sky.temp = 3;
    setClock(december(23, 9));
    await refreshTrips();

    expect(await tripTo('Berlin')).toMatchObject({ temp: 3, weather: { kind: 'forecast' } });
  });
});
