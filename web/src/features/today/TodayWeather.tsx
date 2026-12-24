import { useApp } from '../../lib/store.tsx';
import { ChooseTown, WeatherNow } from '../weather/WeatherNow.tsx';

/** On a phone the weather is in the bar at the top. */
export function TodayWeather({ isWide }: { isWide?: boolean }) {
  const { s: state } = useApp();
  if (state.forecast) {
    return isWide ? <WeatherNow forecast={state.forecast} now={state.now} /> : null;
  }
  return state.settings.place ? null : <ChooseTown />;
}
