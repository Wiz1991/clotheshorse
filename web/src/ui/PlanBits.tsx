// Small things Laundry, Plan and Trip share: a clock, dates, picture strips, and what a suitcase still needs.
import { useEffect, useMemo, useState } from 'react';
import type { Item, State, Trip } from '../../../shared/types.ts';
import { DAY, availFor, basicText, cap, dayName, dryClean, dryWhen, loadOf, pack, washOn, type Avail, type LoadKey } from '../../../shared/logic.ts';
import { dryOf, selectOf, washes, type Wash } from '../../../shared/washing.ts';
import { useApp } from '../lib/store.tsx';
import { date, soon } from '../lib/words.ts';
import { Icon, Pic } from './kit.tsx';
import { Button } from './shadcn/button.tsx';

/** The time, ticking, so deadlines and drying times move without a reload. */
export function useNow(ms = 15000) { const [t, set] = useState(Date.now); useEffect(() => { const f = () => set(Date.now()), i = setInterval(f, ms); document.addEventListener('visibilitychange', f); return () => { clearInterval(i); document.removeEventListener('visibilitychange', f); }; }, [ms]); return t; }
/** The state with a clock that keeps going when the server cannot be reached. */
export function useLive(now: number): State { const { s } = useApp(), late = Math.floor(Math.max(0, now - s.now) / 12e4); return useMemo(() => late ? { ...s, now } : s, [s, late]); }

const PROPER = /^(oxford|breton|chelsea|cuban|harris|aran|harrington|fair isle|bermuda|panama|derby|chesterfield)\b/i;
const soft = (t: string) => !t || PROPER.test(t) || /^(T-|[A-Z]{2}|[A-Z]\d)/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
/** "white Oxford shirt": how a garment is called inside a sentence. */
export const called = (i: Item) => { const c = (i.colour ?? '').trim(), x = i.name || 'item'; return !c || x.toLowerCase().includes(c.toLowerCase()) ? soft(x) : `${c.toLowerCase()} ${soft(x)}`; };
/** "Thu 31 Dec – Sun 3 Jan", "Mon 4 – Thu 7 Jan". */
export const span = (from: number, days: number) => { const a = new Date(from), b = new Date(from + (days - 1) * DAY), f = (d: Date, m: boolean) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', ...(m && { month: 'short' }) }).replace(',', ''); return days === 1 ? f(a, true) : `${f(a, a.getMonth() !== b.getMonth())} – ${f(b, true)}`; };
export const skyText = (w: { temp: number; rain?: boolean }) => `${Math.round(w.temp)}°${w.rain ? ', rain' : ''}`;
/** Red from here on. Anything later is only said, not shouted. */
export const dueSoon = (t: number, now: number) => t < now + DAY;
export const tone = (red: boolean) => 'block text-[13px] ' + (red ? 'text-destructive' : 'text-muted-foreground');
/** "Wash by Thu 16:00", "Dry clean by Thu 16:00". */
export const washBy = (i: Item, by: number) => `${{ clean: 'Dry clean', wipe: 'Wipe clean' }[loadOf(i) as 'clean'] ?? 'Wash'} by ${soon(by)}`;
/** Short words for whether a piece can be worn at a time. Empty when it simply can. */
export const availWords = (a: Avail, i: Item) => a.k === 'wash' ? washBy(i, a.by!) : a.k === 'no' ? a.from ? 'Not ready' : 'Away' : a.from ? dryClean(i) ? `Back ${dayName(a.from)}` : `Dry ${dryWhen(a.from)}` : '';
/** The picture that goes with it. */
export const startIcon = (k: LoadKey) => k === 'clean' || k === 'wipe' ? 'ok' as const : 'washing' as const;
export const startWord = (k: LoadKey) => k === 'clean' ? 'Dropped off' : k === 'wipe' ? 'Done' : 'Start wash';
export const startToast = (k: LoadKey) => k === 'clean' ? 'At the cleaner' : k === 'wipe' ? 'Clean' : 'Washing';

/** Small pictures in a line. With `pick` each one is a button. `fit`: one outfit, always in one row. `row`: the same, small. */
export function Strip({ items, big, fit, row, max = 99, pick, className = '' }: { items: Item[]; big?: boolean; fit?: boolean; row?: boolean; max?: number; pick?: (i: Item) => void; className?: string }) {
  const box = (fit ? 'aspect-[4/5] min-w-0 flex-1 max-w-16' : row ? 'aspect-[4/5] w-11 min-w-0' : big ? 'h-20 w-16' : 'h-14 w-11') + ' block bg-tile p-0.5', more = items.length - max;
  return <span className={(fit || row ? 'flex gap-1 ' : 'flex flex-wrap gap-1 ') + className} {...(!pick && { role: 'img', 'aria-label': items.map(i => i.name).join(', ') })}>{items.slice(0, max).map(i => { const img = <Pic item={i} w={big ? 240 : 160} alt="" className="size-full object-contain [&.photo]:object-cover" />; return pick ? <button type="button" key={i.id} className={box + ' hover:opacity-70'} title={i.name} aria-label={`Swap ${i.name}`} onClick={() => pick(i)}>{img}</button> : <span key={i.id} className={box} title={i.name}>{img}</span>; })}{more > 0 && <span className={(row ? 'self-center' : 'h-14') + ' grid w-7 shrink-0 place-items-center text-[13px] text-muted-foreground'}>+{more}</span>}</span>;
}
/** By when a load has to start, or the wash day for it: "By Thu 16:00", "Wash tomorrow". Red when it is time. */
export function Deadline({ w, by, why, big }: { w: Pick<Wash, 'k'>; by?: number; why?: string; big?: boolean }) {
  const { s } = useApp(), now = Date.now(); if (by === undefined || by === Infinity) return null; const on = w.k === 'clean' || w.k === 'wipe' ? undefined : washOn(by, now, s.settings.washDays), day = on === undefined || date(on) === date(by) ? '' : date(on);
  return <span className={'line-clamp-2 ' + (big ? 'text-base ' : 'text-[13px] ') + (dueSoon(by, now) || on !== undefined && on <= now ? 'text-destructive' : 'text-muted-foreground')}>{day ? `Wash ${/^To/.test(day) ? day.toLowerCase() : day}` : `By ${soon(by)}`}{why && ` for ${why}`}</span>;
}
/** "1 h 30" stays on one line. */
export const tight = (t: string) => t.replace(/\d+ (h|min)( \d+)?/g, x => x.replaceAll(' ', '\u00a0')).replaceAll(' ·', '\u00a0·');
/** What to select at the machine, in the order one does it, and below it how to dry. */
export function LoadLines({ w, big }: { w: Wash; big?: boolean }) {
  const dry = dryOf(w); return <><span className={'block ' + (big ? 'text-xl font-medium' : 'text-sm')}>{selectOf(w).map(x => x.replaceAll(' ', '\u00a0')).join('\u00a0· ')}</span>
    {dry.length > 0 && <span className={'flex flex-wrap gap-x-3 text-muted-foreground ' + (big ? 'text-base' : 'text-[13px]')}>{dry.map(t => <span key={t}>{tight(t)}</span>)}</span>}
    {w.none && <span className={'block text-warn ' + (big ? 'text-base' : 'text-[13px]')}>{w.none}</span>}</>;
}
/** One load: what it is, what to select, by when, its pictures and the button that starts it. No button while it is still to be worn first. */
export function LoadRow({ w, by, why, open, start }: { w: Wash; by?: number; why?: string; open?: () => void; start?: () => void }) {
  const text = <><span className="flex items-center gap-1 text-sm font-medium group-hover:underline underline-offset-4">{w.name}{open && <Icon k="next" size={16} />}</span><LoadLines w={w} /><Deadline w={w} by={by} why={why} />{w.dye.length > 0 && <span className="block text-[13px] text-warn">Colours may run</span>}</>;
  return <li className={LOAD}>
    {open ? <button type="button" className="group flex min-h-11 flex-col justify-center text-left max-sm:col-span-2" onClick={open}>{text}</button> : <div className="max-sm:col-span-2">{text}</div>}
    <Strip items={w.items} big className={LOAD_PICS} />
    {start && <Button variant="outline" size="sm" aria-label={`${startWord(w.k)}, ${w.name}`} onClick={start}><Icon k={startIcon(w.k)} />{startWord(w.k)}</Button>}</li>;
}
export const LOAD_PICS = 'max-sm:[&>span]:h-14 max-sm:[&>span]:w-11';
/** Words, pictures, button. On a phone the words get the whole width and the button stands beside the pictures. */
export const LOAD = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-4 max-sm:items-end sm:grid-cols-[17rem_minmax(0,1fr)_auto] lg:grid-cols-[21rem_minmax(0,1fr)_auto]';
/** The bar with the buttons at the bottom of a long dialog. It stays in sight. */
export const FOOT = 'sticky -bottom-5 -mx-5 -mb-5 flex items-center justify-end gap-2 border-t bg-background px-5 py-3 max-sm:shadow-[0_3rem_0_var(--background)]';
/** The three dots, lined up with the edge of the page, and menu rows a finger can hit. */
export const DOTS = '-mr-3 pointer-fine:-mr-2', ROW = 'min-h-11 pointer-fine:min-h-9';
/** Height of a text field: a finger on touch, less with a mouse. */
export const TALL = 'h-11! pointer-fine:h-10!';

export const basicId = (what: string) => 'basic:' + what;
export interface Basic { what: string; name: string; n: number }
export interface Suitcase { k: ReturnType<typeof pack>; items: Item[]; basics: Basic[]; extra: Set<string>; ticked: Set<string>; done: number; total: number; late: Item[]; loads: { w: Wash; by: number }[] }
/** Everything the packing screen and the trip row count. Basics are ticked under their own names, so they never touch the wardrobe. */
export function suitcase(s: State, trip: Trip): Suitcase {
  const k = pack(s, trip), can = availFor(s, trip.from, trip.id), inList = new Set(k.list.map(i => i.id)), ticked = new Set(trip.packed), more = trip.packed.flatMap(id => inList.has(id) ? [] : s.items.filter(i => i.id === id)), items = [...k.list, ...more];
  const basics = [...k.basics.map(b => ({ ...b, name: cap(basicText(b)) })), { what: 'Toiletries', name: 'Toiletries', n: 1 }];
  const planned = (trip.state ?? 'planned') === 'planned', late = planned ? k.list.filter(i => !ticked.has(i.id) && can(i).k === 'no') : [];
  const by = new Map(k.wash.map(x => [x.i.id, x.by])), loads = planned ? washes(k.wash.map(x => x.i), s.machine, s.settings).map(w => ({ w, by: Math.min(...w.items.map(i => by.get(i.id)!)) })).sort((a, b) => a.by - b.by) : [];
  return { k, items, basics, extra: new Set(more.map(i => i.id)), ticked, done: items.filter(i => ticked.has(i.id)).length + basics.filter(b => ticked.has(basicId(b.what))).length, total: items.length + basics.length, late, loads };
}

/** Text to the clipboard, also where the page is not served over https and the modern way is switched off. */
export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* plain http: fall through */ }
  const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, t.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* reported below */ } a.remove(); return ok;
}
export const timeValue = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** A tick box with a finger-sized area around it. */
export const TICK = 'relative size-5 after:absolute after:-inset-[13px]';
