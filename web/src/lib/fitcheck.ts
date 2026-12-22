// Judging a garment before it is bought: one verdict from body measurements or from the best-fitting piece, and which size to take.
import { list } from './words.ts';
import type { Body, GarmentFit, GarmentType, Item, Slot, State } from '../../../shared/types.ts';
import { compare, fit, kindOf, slot, type FitRow } from '../../../shared/logic.ts';
import { signed, type Unit } from './figure.ts';

export type Piece = Pick<Item, 'type' | 'fit'> & { comp?: Item['comp'] };
export type RefSlot = keyof NonNullable<Body['refs']>;
export const FIT_SLOTS: RefSlot[] = ['top', 'mid', 'outer', 'full', 'bottom'];
export const fits = (i: Pick<Item, 'type'>) => (FIT_SLOTS as Slot[]).includes(slot(i));
export const hasBody = (b: Body) => !!(b.chest || b.waist || b.hip || b.shoulder || b.arm || b.inseam);
/** The piece the person said fits best, for the same part of the body. */
export function refOf(s: Pick<State, 'items' | 'settings'>, i: Pick<Item, 'type'> & { id?: string }): Item | undefined { const k = slot(i) as RefSlot, id = s.settings.body.refs?.[k]; return id && id !== i.id ? s.items.find(x => x.id === id) : undefined; }

export interface Judged { k: 'ok' | 'warn' | 'bad' | 'unknown'; text: string; by: 'body' | 'ref' | null; why?: 'body' | 'garment'; rows: FitRow[]; ref: ReturnType<typeof compare>; off: number }
/** Body measurements decide when there are any; without them, the best-fitting piece does. Neither: unknown, and what is missing. */
export function judge(i: Piece, body: Body, ref?: Pick<Item, 'fit'> & { type?: GarmentType }): Judged {
  const f = fit(i, body), c = compare(i, ref), has = !!i.fit && Object.values(i.fit).some(Boolean), away = c ? c.rows.reduce((a, r) => a + Math.abs(r.d), 0) / c.rows.length : 0;
  if (f) { const mid = f.rows.reduce((a, r) => a + Math.abs(r.diff - (r.band[1] + r.band[2]) / 2) / Math.max(4, r.band[3] - r.band[0]), 0) / f.rows.length; return { k: f.ok ? 'ok' : f.fixable ? 'warn' : 'bad', text: f.verdict, by: 'body', rows: f.rows, ref: c, off: (f.ok ? 0 : f.fixable ? 100 : 200) + 10 * f.rows.filter(r => r.k === 'tight' || r.k === 'loose').length + (c ? away : mid * 10) }; }
  if (c) { const cut = ref?.type && ref.type !== i.type ? c.rows.filter(r => !['Length', 'Hem', 'Rise'].includes(r.part)) : c.rows, rows = cut.length ? cut : c.rows, /* a tee is shorter than a shirt by design */ k = rows.some(r => r.k === 'size') ? 'bad' : rows.some(r => r.k === 'noticeable') ? 'warn' : 'ok'; return { k, text: { ok: 'Fits', warn: 'Nearly the same', bad: 'Does not fit' }[k], by: 'ref', rows: [], ref: c, off: { ok: 0, warn: 100, bad: 200 }[k] + away }; }
  return { k: 'unknown', text: 'Unknown', by: null, why: has ? 'body' : 'garment', rows: [], ref: null, off: 1e6 };
}
export interface Sized { size: string; fit?: GarmentFit; note?: string; error?: string }
/** The size to take, and why in one sentence. null when nothing can be said. */
export function bestSize(type: GarmentType, sizes: Sized[], body: Body, ref?: Pick<Item, 'fit'>, comp?: Item['comp']): { at: number; text: string } | null {
  const all = sizes.map((z, at) => ({ at, size: z.size, j: judge({ type, fit: z.fit, comp }, body, ref) })).filter(x => x.j.k !== 'unknown').sort((a, b) => a.j.off - b.j.off); if (!all.length) return null;
  const [a, b] = all, bad = a.j.rows.filter(r => r.k === 'tight' || r.k === 'loose'), small = (r: FitRow) => `${r.text.toLowerCase()} at the ${r.part.toLowerCase()}`;
  if (a.j.k === 'bad') return { at: a.at, text: all.length > 1 ? `None fits. ${a.size} is closest${bad[0] ? `, ${small(bad[0])}` : ''}.` : `${a.size} does not fit${bad[0] ? `, ${small(bad[0])}` : ''}.` };
  if (a.j.k === 'warn' && a.j.by === 'body') return { at: a.at, text: `${a.size}, altered at the ${bad.map(r => r.part.toLowerCase()).join(' and ')}.` };
  const why = !b ? '' : b.j.k !== 'ok' && b.j.rows.length ? (r => r ? ` ${b.size} is ${small(r)}.` : '')(b.j.rows.find(r => r.k === 'tight' || r.k === 'loose')) : a.j.ref && b.j.ref ? '' : ` ${b.size} also fits.`;
  return { at: a.at, text: `${a.size} fits.${why}` };
}

const RUN = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
/** A size and its two neighbours, to compare side by side. */
export function around(size: string | undefined): string[] {
  const z = (size ?? '').trim().toUpperCase(), n = RUN.indexOf(z === '2XL' ? 'XXL' : z); if (n >= 0) return RUN.slice(Math.max(0, n - 1), n + 2);
  const m = /^(W|EU|UK|US)?\s?(\d{1,2})(?:\s?[/X]\s?L?(\d{2}))?$/.exec(z); if (!m) return z ? [size!.trim()] : [];
  const v = +m[2], step = v >= 40 || m[1] === 'EU' || m[1] === 'UK' && v < 24 || v < 20 ? 2 : 1; return [v - step, v, v + step].filter(x => x > 0).map(x => `${m[1] ? m[1] + ' ' : ''}${x}${m[3] ? '/' + m[3] : ''}`);
}
const bare = (z: string) => z.toUpperCase().replace(/^(?:W|EU|UK|US)\s?(?=\d)/, '').replace(/^2XL$/, 'XXL').replace(/\s/g, '');
/** The sizes of one product worth a look: the usual one and its neighbours if the shop has them, else a few from the middle of what it has. */
export function among(size: string | undefined, shop: string[]): string[] {
  const near = around(size), same = (a: string, b: string) => a === b || (!a.includes('/') || !b.includes('/')) && a.split('/')[0] === b.split('/')[0]; if (!shop.length) return near;
  const has = shop.filter(z => near.some(n => same(bare(n), bare(z)))), from = Math.max(0, Math.floor((shop.length - 5) / 2)); return has.length ? has.slice(0, 5) : shop.slice(from, from + 5);
}
export const readSizes = (t: string) => [...new Set(t.split(/[,;\n]+|\s{2,}|\s+(?:and|or)\s+/i).flatMap(x => /^[a-z\d]{1,4}(\s+[a-z\d]{1,4})+$/i.test(x.trim()) && !/^(eu|uk|us|w)\s|^one size$/i.test(x.trim()) ? x.trim().split(/\s+/) : [x.trim()]).filter(Boolean).map(x => x.length < 5 ? x.toUpperCase() : x))].slice(0, 5);

const LEVEL: Record<FitRow['k'], string> = { tight: 'Too tight', snug: 'Close', good: 'Right', roomy: 'Roomy', loose: 'Too big' };
const LONG: Record<FitRow['k'], string> = { tight: 'Too short', snug: 'A bit short', good: 'Right', roomy: 'A bit long', loose: 'Too long' };
const NARROW: Record<FitRow['k'], string> = { tight: 'Too narrow', snug: 'Narrow', good: 'Right', roomy: 'Wide', loose: 'Too wide' };
export const level = (r: Pick<FitRow, 'part' | 'k'>) => (r.part === 'Sleeves' || r.part === 'Leg' ? LONG : r.part === 'Shoulders' ? NARROW : LEVEL)[r.k];
/** The same against the best-fitting piece. */
export const refWords = (r: { part: string; d: number }, u: Unit) => Math.abs(r.d) < .3 ? 'The same' : `${signed(r.d, u).replace(/^[+−]/, '')} ${/Length|Leg|Sleeves|Rise/.test(r.part) ? r.d > 0 ? 'longer' : 'shorter' : r.d > 0 ? 'wider' : 'narrower'}`;

/** What to ask a shop that gives no garment measurements. The name of the product, when known, says which one is meant. */
export function question(type: GarmentType, sizes: string[], name?: string): string {
  const s = slot({ type }), kind = kindOf({ type }), what = s === 'bottom' && type !== 'skirt' ? 'the waist, the hips and the inside leg' : type === 'skirt' ? 'the waist, the hips and the length' : s === 'full' ? 'the chest, the waist, the hips and the length' : 'the chest from armpit to armpit, the shoulders, the sleeve and the length';
  return `Hello, could you tell me what the ${name?.trim() || kind} ${/[^s]s$/.test(kind) ? 'measure' : 'measures'} laid flat${sizes.length ? ` in ${sizes.length > 1 ? 'sizes' : 'size'} ${list(sizes)}` : ''}? I need ${what}, in centimetres. I mean the garment itself, not the body size it is made for. Thank you.`;
}
