import { after, cap, care, dryClean, dryText, isWorn, where } from '../../../shared/logic.ts';
import type { Item, Settings, State } from '../../../shared/types.ts';
import { heatOf } from '../../../shared/washing.ts';

const DAY = 864e5;
const at0 = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const daysTo = (t: number) => Math.round((at0(t) - at0(Date.now())) / DAY);
const F = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleString('en-GB', o);
export const time = (t: number) => F(t, { hour: '2-digit', minute: '2-digit' });
export const day = (t: number) => {
  const g = daysTo(t);
  return g === 0
    ? 'today'
    : g === 1
      ? 'tomorrow'
      : g === -1
        ? 'yesterday'
        : g > 1 && g < 7
          ? F(t, { weekday: 'long' })
          : F(t, { weekday: 'short', day: 'numeric', month: 'short' });
};
export const when = (t: number) => `${day(t)} at ${time(t)}`;
export const n = (k: number, one: string, many = one + 's') => `${k} ${k === 1 ? one : many}`;
export const list = (a: string[]) =>
  a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
export const money = (v: number | undefined, c = 'GBP') =>
  v === undefined
    ? ''
    : new Intl.NumberFormat('en-GB', {
        style: 'currency',
        currency: c,
        minimumFractionDigits: v % 1 ? 2 : 0,
      }).format(v);
export function careWords(i: Item) {
  const c = care(i);
  const out: string[] = [];
  out.push(
    c.wash === 'dryclean'
      ? 'Dry clean only'
      : c.wash === 'wipe'
        ? 'Wipe clean, do not wash'
        : c.wash === 'wool'
          ? `Wool wash at ${c.temp ?? 30}°`
          : c.wash === 'hand'
            ? 'Hand wash'
            : `Machine wash at ${c.temp ?? 30}°${c.mild ? ', gentle' : ''}`,
  );
  if (c.wash !== 'wipe' && c.wash !== 'dryclean') {
    out.push(
      heatOf(i)
        ? c.heat === 2
          ? 'Tumble dry'
          : 'Tumble dry low'
        : i.careRules?.some(rule => rule === 'dry-flat' || rule === 'line-dry')
          ? ''
          : c.wash === 'wool'
            ? 'Dry flat'
            : 'Line dry',
    );
  }
  if (c.iron) {
    out.push(c.iron > 1 ? 'Iron on medium' : 'Iron cool');
  }
  if (!c.bleach && c.wash !== 'wipe') {
    out.push('Do not bleach');
  }
  return out.filter(Boolean);
}
/** "14:00" today, "Thu 14:00" after that. */
export const soon = (t: number) =>
  daysTo(t) <= 0
    ? time(t)
    : daysTo(t) < 7
      ? F(t, { weekday: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', '')
      : day(t);
export const date = (t: number) => {
  const g = daysTo(t);
  return g === 0
    ? 'Today'
    : g === 1
      ? 'Tomorrow'
      : F(t, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
};
export function statusText(i: Item, s?: Settings) {
  const w = where(i, Date.now(), s);
  if (w.k === 'washing' || w.k === 'drying') {
    return dryClean(i)
      ? 'Cleaner, b' + dryText([i], Date.now(), s).slice(1)
      : dryText([i], Date.now(), s);
  }
  if (w.k === 'basket') {
    return 'Laundry';
  }
  if (w.k === 'away') {
    return i.status === 'packed' ? 'Packed' : i.status === 'repair' ? 'Repair' : 'Away';
  }
  return after(i) === 'wardrobe' ? '' : isWorn(i, Date.now(), s) ? 'Worn' : 'Clean';
}
/** Said under a piece of an outfit only when it says something: how often it was worn since the last wash. */
export const wornNote = (i: Item, s: Pick<State, 'now' | 'settings'>) =>
  isWorn(i, s.now, s.settings) ? `Worn ${i.wears}×` : '';
/** Price divided by times worn. Undefined while the price is unknown. */
export const costPerWear = (i: Item) =>
  i.price === undefined ? undefined : i.price / Math.max(1, i.total);
export { cap };
/** What this server can do with AI. A control for something it cannot do is left out. */
export const able = (s: State, k: keyof NonNullable<State['can']>) => !!s.can?.[k];
/** The care label in a few words: "30°, tumble dry". */
export function careShort(i: Item): string {
  const c = care(i);
  if (c.wash === 'dryclean') {
    return 'Dry clean';
  }
  if (c.wash === 'wipe') {
    return 'Wipe clean';
  }
  const wash =
    c.wash === 'hand'
      ? 'Hand wash'
      : `${c.temp ?? 30}°${c.wash === 'wool' ? ' wool' : c.mild ? ' gentle' : ''}`;
  return `${wash}, ${c.tumble ? 'tumble dry' : c.wash === 'wool' ? 'dry flat' : 'line dry'}`;
}
