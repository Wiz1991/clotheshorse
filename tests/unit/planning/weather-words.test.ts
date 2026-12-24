// What Today says about the weather, from forecasts with and without the details.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { fetchForecast } from '../../../server/modules/planning/weather.ts';
import type { Forecast, Hour } from '../../../shared/types.ts';
import { rainText, skyWord } from '../../../web/src/ui/WeatherBits.tsx';
import { startFakeWeather } from '../../fakes/weather.ts';

const at = (h: number) => new Date(2026, 11, 22, h).getTime();
const f = (wet: number[], more: Partial<Hour> = { chance: 80, code: 61 }): Forecast => ({
  place: 'x',
  fetched: at(9),
  now: { temp: 5, feels: 2, rain: false },
  days: [],
  hours: Array.from({ length: 48 }, (_, h) => ({
    at: at(h),
    temp: 5,
    feels: 2,
    rain: wet.includes(h) ? 1 : 0,
    ...(wet.includes(h) && more),
  })),
});
test('rain is named by when it matters', () => {
  expect(rainText(f([]), at(9))).toBe('');
  expect(rainText(f([14, 15, 16]), at(9))).toBe('Rain 14:00 to 17:00');
  expect(rainText(f([8, 9, 10]), at(9) + 6e5)).toBe('Rain until 11:00');
  expect(rainText(f([20, 21, 22, 23]), at(9))).toBe('Rain from 20:00');
  expect(rainText(f([9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]), at(9))).toBe(
    'Rain for the rest of the day',
  );
  expect(rainText(f([14, 15, 19]), at(9)), 'the first spell').toBe('Rain 14:00 to 16:00');
  expect(rainText(f([26]), at(9)), 'tomorrow is not today').toBe('');
  expect(rainText(f([7]), at(9)), 'over').toBe('');
  expect(rainText(f([14], { chance: 15, code: 61 }), at(9)), 'unlikely').toBe('');
  expect(rainText(f([14], { chance: 90, code: 73 }), at(9))).toBe('Snow 14:00 to 15:00');
  expect(rainText(f([14], {}), at(9)), 'from an older forecast').toBe('Rain 14:00 to 15:00');
});
test('every code has a word', () => {
  for (const c of [
    0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86,
    95, 96, 99,
  ]) {
    expect(skyWord({ code: c }), String(c)).toBeTruthy();
  }
  expect(skyWord({ code: 0 })).toBe('Clear');
  expect(skyWord({ rain: true })).toBe('Rain');
  expect(skyWord({})).toBe('Cloudy');
  expect(skyWord({ code: 66 })).toBe('Freezing rain');
});
let w: Awaited<ReturnType<typeof startFakeWeather>>;
const was = process.env.OPEN_METEO_BASE_URL;
beforeAll(async () => {
  w = await startFakeWeather({ rain: 0.4 });
  process.env.OPEN_METEO_BASE_URL = w.url;
});
afterAll(async () => {
  await w.close();
  was === undefined
    ? delete process.env.OPEN_METEO_BASE_URL
    : (process.env.OPEN_METEO_BASE_URL = was);
});
test('wind, chance of rain, sky, humidity and the sun come along', async () => {
  const x = await fetchForecast(51.51, -0.13, 'London', 7);
  expect(x.now).toMatchObject({ code: 61, wind: 14, humidity: 78, rain: true });
  expect(x.hours[0]).toMatchObject({ code: 61, chance: 85, wind: 14, night: true });
  expect(x.hours[12].night).toBeUndefined();
  expect(x.days[0]).toMatchObject({ code: 63, chance: 90, wind: 22 });
  expect(x.days[0].sunset! - x.days[0].sunrise!).toBe(11 * 36e5);
});
