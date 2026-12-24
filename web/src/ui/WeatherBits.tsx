// A shim: all of this moved to features/weather, with words for names. New code imports it from there.
import type { Forecast } from '../../../shared/types.ts';
import { summariseWeather } from '../features/weather/forecast.ts';
import { SkyIcon as NewSkyIcon } from '../features/weather/SkyIcon.tsx';
import type { SkyLike } from '../features/weather/sky-kinds.ts';
import { WeatherNow as NewWeatherNow } from '../features/weather/WeatherNow.tsx';

export { describeRain as rainText } from '../features/weather/forecast.ts';
export { describeSky as skyWord } from '../features/weather/sky-kinds.ts';
export { ChooseTown as NoWeather } from '../features/weather/WeatherNow.tsx';

// These have the old, short names of the properties too.
export const SkyIcon = ({ w, size }: { w: SkyLike; size?: number }) => (
  <NewSkyIcon sky={w} size={size} />
);
export const WeatherNow = ({ f, now, bar }: { f: Forecast; now: number; bar?: boolean }) => (
  <NewWeatherNow forecast={f} now={now} isInBar={bar} />
);
export function glance(f: Forecast, now: number) {
  const { sky, temperature: temp, word, range } = summariseWeather(f, now);
  return { sky, temp, word, range: range && `${range.low} to ${range.high}` };
}
