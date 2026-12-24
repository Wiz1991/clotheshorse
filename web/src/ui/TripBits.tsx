// A shim: this moved to features/planning/trip-words.ts and TripDayWeather.tsx.
import type { Trip } from '../../../shared/types.ts';
import { TripDayWeather } from '../features/planning/TripDayWeather.tsx';

export {
  describeTripWeather as tripSky,
  nameTripDay as dayName,
} from '../features/planning/trip-words.ts';
export const DaySky = ({ t, d }: { t: Trip; d: number }) => <TripDayWeather trip={t} day={d} />;
