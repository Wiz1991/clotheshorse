// The weather as an icon, as a strip of hours, and in full for the week. Codes are those of the World Meteorological Organization, as Open-Meteo sends them.
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudHail, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun, type LucideIcon } from 'lucide-react';
import type { Forecast, Hour, Sky as Bits } from '../../../shared/types.ts';
import { HOUR } from '../../../shared/logic.ts';
import { time } from '../lib/words.ts';
import { Icon, Sheet } from './kit.tsx';

const KINDS: [RegExp, string, LucideIcon, LucideIcon?][] = [[/^0$/, 'Clear', Sun, Moon], [/^[12]$/, 'Partly cloudy', CloudSun, CloudMoon], [/^3$/, 'Cloudy', Cloud], [/^4[58]$/, 'Fog', CloudFog], [/^5\d$/, 'Drizzle', CloudDrizzle], [/^(6[67])$/, 'Freezing rain', CloudHail], [/^(6[1-5]|8[0-2])$/, 'Rain', CloudRain], [/^(7\d|8[56])$/, 'Snow', CloudSnow], [/^9\d$/, 'Thunderstorm', CloudLightning]];
/** Forecasts from before the codes were kept only know rain. */
const kind = (w: Bits & { rain?: boolean | number }) => KINDS.find(k => k[0].test(String(w.code ?? (w.rain ? 61 : 3)))) ?? KINDS[2];
export const skyWord = (w: Bits & { rain?: boolean | number }) => w.night && w.code === 0 ? 'Clear' : kind(w)[1];
export const SkyIcon = ({ w, size = 20 }: { w: Bits & { rain?: boolean | number }; size?: number }) => { const [, , Day, Night] = kind(w), I = w.night && Night ? Night : Day; return <I size={size} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />; };
const deg = (t: number) => `${Math.round(t)}°`, clock = (t: number) => new Date(t).getHours().toString().padStart(2, '0');
/** "Rain 14 to 17", "Rain until 16", or nothing when it stays dry. Only what is still to come today. */
export function rainText(f: Forecast, now: number): string {
  const end = new Date(now).setHours(24, 0, 0, 0), wet = f.hours.filter(h => h.at + HOUR > now && h.at < end && (h.rain >= .2 && (h.chance ?? 100) >= 40)); if (!wet.length) return ''; const word = wet.some(h => /^(7\d|8[56])$/.test(String(h.code))) ? 'Snow' : 'Rain', from = wet[0].at, last = wet.findLast((h, i) => i === 0 || h.at - wet[i - 1].at <= HOUR * 1.5)!, to = last.at + HOUR;
  return from <= now ? to >= end ? `${word} for the rest of the day` : `${word} until ${clock(to)}:00` : to >= end ? `${word} from ${clock(from)}:00` : `${word} ${clock(from)}:00 to ${clock(to)}:00`;
}
const rainy = (h: Hour) => (h.chance ?? 0) >= 20;
/** One column of hours. `wet`: somewhere in this row it may rain, so every column keeps the room for it and the rows line up. */
const HourCell = ({ h, now, wet, className }: { h: Hour; now: number; wet: boolean; className: string }) => <li className={'grid shrink-0 content-start justify-items-center gap-1.5 text-[13px] leading-none whitespace-nowrap tabular-nums ' + className}><span className="text-muted-foreground">{h.at <= now ? 'Now' : clock(h.at)}</span><SkyIcon w={h} size={24} /><span className="text-[15px]">{deg(h.temp)}</span>{wet && <span className="h-[1em]">{rainy(h) && `${h.chance}%`}</span>}</li>;
/** The hours from now on. What was measured lately stands for the first, so that "Now" says the same everywhere. */
function ahead(f: Forecast, now: number, n: number): Hour[] { const l = f.hours.filter(h => h.at + HOUR > now).slice(0, n); return l.length && Math.abs(now - f.fetched) < 2 * HOUR && f.now ? [{ ...l[0], ...f.now, rain: l[0].rain, at: l[0].at }, ...l.slice(1)] : l; }
const todayOf = (f: Forecast, now: number) => f.days.find(d => d.date === new Date(now).toLocaleDateString('sv')) ?? f.days[0];

/** How many hours stand in a row of this width and how far they are apart: every hour where twelve fit, else every second or third, so that a phone sees about twelve hours ahead as well. */
export function hoursFor(width: number): { n: number; step: number } {
  if (width >= 552) return { n: Math.max(12, Math.min(16, Math.floor(width / 54))), step: 1 };
  const n = Math.max(3, Math.min(7, Math.floor(width / 46))); return { n, step: n >= 6 ? 2 : 3 };
}
/** Every column speaks for the hours up to the next one: the rain between them is not left out. The first keeps its own sky, it is now. */
const spread = (l: Hour[], step: number) => step === 1 ? l : l.filter((_, k) => k % step === 0).map((h, k) => { const wettest = l.slice(k * step, (k + 1) * step).reduce((a, b) => (b.chance ?? 0) > (a.chance ?? 0) ? b : a); return rainy(wettest) ? { ...h, chance: wettest.chance, ...(k > 0 && { code: wettest.code, night: wettest.night }) } : h; });
/** The coming hours over the full width. It measures its own box, not the window, and never scrolls. */
function Hours({ f, now }: { f: Forecast; now: number }) {
  const ref = useRef<HTMLUListElement>(null), [{ n, step }, set] = useState({ n: 0, step: 1 });
  useLayoutEffect(() => { const e = ref.current!, look = () => set(o => { const x = hoursFor(e.clientWidth); return x.n === o.n && x.step === o.step ? o : x; }), r = new ResizeObserver(look); look(); r.observe(e); return () => r.disconnect(); }, []);
  const l = useMemo(() => spread(ahead(f, now, n * step), step), [f, now, n, step]), wet = l.some(rainy);
  return <ul ref={ref} className="flex w-full min-w-0 flex-1 justify-between" aria-hidden="true">{l.map(h => <HourCell key={h.at} h={h} now={now} wet={wet} className="w-9" />)}</ul>;
}
/** Under the heading of Today: now, what is coming, and the next hours. Opens the week. Three shapes, by the width of the box it stands in: everything below each other, the facts beside the words, and all in one row. */
export function WeatherNow({ f, now }: { f: Forecast; now: number }) {
  const [open, set] = useState(false), today = todayOf(f, now), cur = ahead(f, now, 1)[0] ?? f.now, word = rainText(f, now) || skyWord(cur), facts = [`Feels like ${deg(cur.feels)}`, today && `Low ${deg(today.min)}`, today && `High ${deg(today.max)}`].filter(x => !!x) as string[];
  return <div className="@container mb-8"><button type="button" aria-label={`Weather in ${f.place}, ${deg(cur.temp)}, ${word}`} onClick={() => set(true)} className="flex w-full flex-col gap-5 border-y py-4 text-left hover:bg-muted/50 @min-[940px]:flex-row @min-[940px]:items-center @min-[940px]:gap-12">
      <span className="grid w-full shrink-0 grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-2 @min-[340px]:gap-x-3 @min-[600px]:grid-cols-[auto_auto_minmax(0,1fr)_auto] @min-[940px]:w-auto @min-[940px]:grid-cols-[auto_auto_auto] @min-[940px]:gap-y-0">
        <span className="[&>svg]:size-8 @min-[340px]:[&>svg]:size-9 @min-[940px]:row-span-2"><SkyIcon w={cur} size={36} /></span><span className="text-[28px] leading-none font-medium tabular-nums @min-[340px]:text-3xl @min-[340px]:leading-none @min-[940px]:row-span-2">{deg(cur.temp)}</span>
        <span className="text-[clamp(14px,5cqw,20px)] leading-tight font-medium text-balance @min-[940px]:self-end @min-[940px]:text-base">{word}</span>
        <span className="col-span-full flex flex-wrap gap-x-4 text-sm text-muted-foreground tabular-nums @min-[600px]:col-span-1 @min-[940px]:self-start">{facts.map(x => <span key={x} className="whitespace-nowrap">{x}</span>)}</span></span>
      <Hours f={f} now={now} /></button>
    {open && <Week f={f} now={now} close={() => set(false)} />}</div>;
}
/** For the top of the tablet: the same words, large enough to read from the door. A phone has room for the number only. */
export function WeatherGlance({ f, now }: { f: Forecast; now: number }) {
  const cur = ahead(f, now, 1)[0] ?? f.now, today = todayOf(f, now), rain = rainText(f, now), word = rain || skyWord(cur);
  return <p className="flex items-center gap-2 text-lg text-muted-foreground max-sm:text-sm" aria-label={`${deg(cur.temp)}, ${word}`}><SkyIcon w={cur} size={24} /><span className="text-foreground tabular-nums">{deg(cur.temp)}</span><span className="max-sm:hidden">{word}</span>{today && <span className="tabular-nums max-lg:hidden">Low {deg(today.min)}, high {deg(today.max)}</span>}</p>;
}
/** Hours to scroll through, then the days with their range against the whole week. */
function Week({ f, now, close }: { f: Forecast; now: number; close: () => void }) {
  const day = new Date(now).toLocaleDateString('sv'), days = f.days.filter(d => d.date >= day).slice(0, 10), low = Math.min(...days.map(d => d.min)), high = Math.max(...days.map(d => d.max)), wide = Math.max(1, high - low), today = days[0], cur = f.now, facts: [string, string | undefined][] = [['Feels like', deg(cur.feels)], ['Wind', cur.wind === undefined ? undefined : `${cur.wind} km/h`], ['Humidity', cur.humidity === undefined ? undefined : `${cur.humidity}%`], ['Sunrise', today?.sunrise ? time(today.sunrise) : undefined], ['Sunset', today?.sunset ? time(today.sunset) : undefined]];
  const hours = ahead(f, now, 36), wet = hours.some(rainy);
  return <Sheet title={f.place} close={close} wide>
    <dl className="grid grid-cols-3 gap-x-6 gap-y-3 sm:grid-cols-5">{facts.filter(x => x[1]).map(([k, v]) => <div key={k}><dt className="text-[13px] text-muted-foreground">{k}</dt><dd className="text-sm tabular-nums">{v}</dd></div>)}</dl>
    <ul className="-mx-5 flex gap-1 overflow-x-auto border-y px-5 py-3 [scrollbar-width:thin]" aria-label="Next hours" tabIndex={0}>{hours.map(h => <HourCell key={h.at} h={h} now={now} wet={wet} className="w-13" />)}</ul>
    <ul className="divide-y" aria-label="Next days">{days.map(d => <li key={d.date} className="flex min-h-12 items-center gap-3 text-sm"><span className="w-20 shrink-0">{d.date === day ? 'Today' : new Date(d.date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long' }).replace(/^(.{3}).*/, '$1')}{d.date !== day && <span className="text-muted-foreground"> {+d.date.slice(8)}</span>}</span><span className="flex w-16 shrink-0 items-center gap-1.5" title={skyWord(d)}><SkyIcon w={d} />{(d.chance ?? 0) >= 20 && <span className="text-[13px] text-muted-foreground tabular-nums">{d.chance}%</span>}<span className="sr-only">{skyWord(d)}</span></span>
      <span className="w-9 shrink-0 text-right text-muted-foreground tabular-nums">{deg(d.min)}</span><span className="relative h-1 min-w-10 flex-1 rounded-full bg-muted" aria-hidden="true"><span className="absolute inset-y-0 rounded-full bg-foreground" style={{ left: `${(d.min - low) / wide * 100}%`, right: `${(high - d.max) / wide * 100}%` }} /></span><span className="w-9 shrink-0 tabular-nums">{deg(d.max)}</span><span className="w-18 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums max-sm:hidden">{d.wind !== undefined && `${d.wind} km/h`}</span></li>)}</ul>
  </Sheet>;
}
/** Where no town is known yet. */
export const NoWeather = () => <a href="#setup-weather" className="mb-8 flex items-center gap-3 border-y py-3 text-sm no-underline hover:bg-muted/50"><Icon k="sun" />Choose your town for the weather</a>;
