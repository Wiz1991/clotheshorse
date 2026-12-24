// The forecast for home. The service itself is in open-meteo.ts, the temperature of a trip in trip-temperature.ts.

import type { Forecast, Settings } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { fetchForecast, roundCoordinate } from './open-meteo.ts';

export { type Place, places } from './open-meteo.ts';
export { adopt, type TripWeather, tripWeather } from './trip-temperature.ts';

const placeKey = ({ lat, lon }: NonNullable<Settings['place']>) =>
  `${roundCoordinate(lat)},${roundCoordinate(lon)}`;

/** Fetch the forecast for home. Keeps the last good one when the service is down, but never the weather of another town. */
export async function refreshWeather(dresser: Dresser) {
  const { store } = dresser;
  const place = store.settings().place;
  const key = place ? placeKey(place) : '';
  if (store.kv('forecast') && store.kv('forecast:for') !== key) {
    store.change(() => {
      store.setKv('forecast', null);
      store.setKv('forecast:for', null);
    });
  }
  if (!place) {
    return mark(dresser, 'weather', 'off', 'Choose where you live in Settings.');
  }
  try {
    const { tz: _, ...forecast } = await fetchForecast(place.lat, place.lon, place.name);
    const placeNow = store.settings().place;
    if (!placeNow || placeKey(placeNow) !== key) {
      return; // moved while waiting, another refresh is on its way
    }
    store.change(() => {
      store.setKv('forecast', forecast satisfies Forecast);
      store.setKv('forecast:for', key);
    });
    mark(dresser, 'weather', 'on', place.name);
  } catch (error) {
    mark(dresser, 'weather', 'error', (error as Error).message);
    throw error;
  }
}
