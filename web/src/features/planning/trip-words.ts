// What the trip page, the week and the card in the conversation all say about a trip.
import { OCC, type TripDay } from '../../../../shared/logic.ts';
import type { Trip } from '../../../../shared/types.ts';
import { formatWeather } from './plan-words.ts';

/** "8° to 14°". */
export const formatRange = ({ min, max }: { min: number; max: number }) =>
  min === max ? `${min}°` : `${min}° to ${max}°`;

/** The day as the person called it, else its style. */
export const nameTripDay = (trip: Trip, day: TripDay) =>
  trip.how?.what?.[day.d] ?? OCC[day.occ].label;

/** The weather of the whole trip in one line, empty when nothing is known. */
export function describeTripWeather({ weather, temp, rain }: Trip) {
  // the person can have typed something else than what was looked up
  if (weather && weather.temp === temp && !!weather.rain === !!rain) {
    const usually = weather.kind === 'usual' ? 'Usually ' : '';
    return `${usually}${formatRange(weather)}${weather.rain ? ', rain' : ''}`;
  }
  return temp === undefined ? '' : formatWeather({ temp, rain });
}
