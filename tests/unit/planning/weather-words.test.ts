// What Today says about the weather, from forecasts with and without the details.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fetchForecast } from '../../../server/modules/planning/open-meteo.ts';
import type { Forecast, Hour } from '../../../shared/types.ts';
import { describeRain } from '../../../web/src/features/weather/forecast.ts';
import { describeSky } from '../../../web/src/features/weather/sky-kinds.ts';
import { startFakeWeather } from '../../fakes/weather.ts';
import { december } from '../../fixtures/december.ts';
import { withEnv } from '../../fixtures/environment.ts';

const HOUR = 36e5;
const MINUTE = 6e4;

describe('rain on Today', () => {
  const NINE = december(22, 9);
  const LIKELY_RAIN = { chance: 80, code: 61 };
  /** Two days with rain in these hours, counted from the first midnight. */
  const rainIn = (wetHours: number[], details: Partial<Hour> = LIKELY_RAIN): Forecast => ({
    place: 'x',
    fetched: NINE,
    now: { temp: 5, feels: 2, rain: false },
    days: [],
    hours: Array.from({ length: 48 }, (_, hour) => ({
      at: december(22, hour),
      temp: 5,
      feels: 2,
      rain: wetHours.includes(hour) ? 1 : 0,
      ...(wetHours.includes(hour) && details),
    })),
  });
  const restOfTheDay = Array.from({ length: 15 }, (_, i) => 9 + i);

  it.each([
    ['nothing', 'a dry day', [], ''],
    ['both ends', 'a spell later on', [14, 15, 16], 'Rain 14:00 to 17:00'],
    ['the start', 'rain that lasts until midnight', [20, 21, 22, 23], 'Rain from 20:00'],
    ['the whole day', 'rain that does not stop', restOfTheDay, 'Rain for the rest of the day'],
    ['the first spell', 'a day with two', [14, 15, 19], 'Rain 14:00 to 16:00'],
    ['the first spell', 'two long ones', [14, 15, 19, 20], 'Rain 14:00 to 16:00'],
    ['nothing', 'rain tomorrow', [26], ''],
    ['nothing', 'rain that is over', [7], ''],
  ])('says %s for %s', (_says, _day, wetHours, text) => {
    expect(describeRain(rainIn(wetHours), NINE)).toBe(text);
  });

  it('says when it stops while it is raining', () => {
    expect(describeRain(rainIn([8, 9, 10]), NINE + 10 * MINUTE)).toBe('Rain until 11:00');
  });

  it('leaves out rain that is unlikely', () => {
    expect(describeRain(rainIn([14], { chance: 15, code: 61 }), NINE)).toBe('');
  });

  it('calls snow by its name', () => {
    expect(describeRain(rainIn([14], { chance: 90, code: 73 }), NINE)).toBe('Snow 14:00 to 15:00');
  });

  it('works with an older forecast that has no details', () => {
    expect(describeRain(rainIn([14], {}), NINE)).toBe('Rain 14:00 to 15:00');
  });
});

describe('the word for the sky', () => {
  it.each([
    0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86,
    95, 96, 99,
  ])('exists for code %i', code => {
    expect(describeSky({ code })).toBeTruthy();
  });

  it.each([
    [{ code: 0 }, 'Clear'],
    [{ code: 66 }, 'Freezing rain'],
    [{ rain: true }, 'Rain'],
    [{}, 'Cloudy'],
  ])('of %o is %s', (sky, word) => {
    expect(describeSky(sky)).toBe(word);
  });
});

describe('a forecast from the service', () => {
  let weather: Awaited<ReturnType<typeof startFakeWeather>>;
  let forecast: Forecast;
  beforeEach(async () => {
    weather = await startFakeWeather({ rain: 0.4 });
    withEnv(weather.env);
    forecast = await fetchForecast(51.51, -0.13, 'London', 7);
  });
  afterEach(() => weather.close());

  it('has sky, wind, humidity and rain for now', () => {
    expect(forecast.now).toMatchObject({ code: 61, wind: 14, humidity: 78, rain: true });
  });

  it('has sky, chance of rain and wind for each hour, and knows the night', () => {
    const [midnight] = forecast.hours;
    const noon = forecast.hours[12];

    expect(midnight).toMatchObject({ code: 61, chance: 85, wind: 14, night: true });
    expect(noon.night).toBeUndefined();
  });

  it('has sky, chance of rain, wind and the sun for each day', () => {
    const [today] = forecast.days;

    expect(today).toMatchObject({ code: 63, chance: 90, wind: 22 });
    expect(today.sunset! - today.sunrise!).toBe(11 * HOUR);
  });
});
