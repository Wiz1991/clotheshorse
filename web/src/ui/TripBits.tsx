// What the trip page and the card in the conversation both say about a trip: the name of a day, and its weather.
import type { Trip } from '../../../shared/types.ts';
import { OCC, skyOn, type TripDay } from '../../../shared/logic.ts';
import { skyText } from './PlanBits.tsx';
import { SkyIcon, skyWord } from './WeatherBits.tsx';

const range = (w: { min: number; max: number }) => w.min === w.max ? `${w.min}°` : `${w.min}° to ${w.max}°`;
/** The day as the person called it, else its style. */
export const dayName = (t: Trip, d: TripDay) => t.how?.what?.[d.d] ?? OCC[d.occ].label;
export function DaySky({ t, d }: { t: Trip; d: number }) { const w = skyOn(t, d); return w && <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground tabular-nums" title={skyWord(w)}><SkyIcon w={w} size={16} /><span className="sr-only">{skyWord(w)}, </span>{range(w)}</span>; }
/** The weather of the whole trip in one line, empty when nothing is known. */
export const tripSky = (t: Trip) => { const w = t.weather, ours = w && w.temp === t.temp && !!w.rain === !!t.rain; return ours ? `${w.kind === 'usual' ? 'Usually ' : ''}${range(w)}${w.rain ? ', rain' : ''}` : t.temp === undefined ? '' : skyText({ temp: t.temp, rain: t.rain }); };
