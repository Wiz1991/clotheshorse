import { skyOn } from '../../../../shared/logic.ts';
import type { Trip } from '../../../../shared/types.ts';
import { SkyIcon, skyWord } from '../../ui/WeatherBits.tsx';
import { formatRange } from './trip-words.ts';

/** The forecast for one day of a trip. `day` counts from 0. */
export function TripDayWeather({ trip, day }: { trip: Trip; day: number }) {
  const sky = skyOn(trip, day);
  if (!sky) {
    return null;
  }
  return (
    <span
      className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground tabular-nums"
      title={skyWord(sky)}
    >
      <SkyIcon w={sky} size={16} />
      <span className="sr-only">{skyWord(sky)}, </span>
      {formatRange(sky)}
    </span>
  );
}
