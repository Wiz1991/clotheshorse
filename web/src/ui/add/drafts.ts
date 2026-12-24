// What is known about something that is not in the wardrobe yet: what is still in doubt, what is settled and where it came from, and whether it is already there.
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import type { Draft, Item, Source } from '../../../../shared/types.ts';
import { cap, dressy, hsl, shortName, similar, slot } from '../../../../shared/logic.ts';
import { api } from '../../lib/api.ts';
import { family } from '../../lib/colour.ts';
import { useApp } from '../../lib/store.tsx';
import { careWords, date, list, money } from '../../lib/words.ts';
import { forServer } from '../ItemForm.tsx';

/* ---- answers typed on this screen: shown at once, sent after a pause, kept until the server has them ---- */
type Edits = Record<string, Partial<Item>>;
const KEY = 'dresser.draft-edits', load = (): Edits => { try { return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Edits).map(([id, p]) => [id, Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v ?? undefined]))])); } catch { return {}; } };
let edits = load(); const subs = new Set<() => void>(), timers = new Map<string, number>();
const put = (e: Edits) => { edits = e; try { Object.keys(e).length ? localStorage.setItem(KEY, JSON.stringify(e, (_, v) => v === undefined ? null : v)) : localStorage.removeItem(KEY); } catch { /* private mode: memory is enough */ } subs.forEach(f => f()); };
const forget = (id: string) => { clearTimeout(timers.get(id)); const { [id]: _, ...rest } = edits; put(rest); };
const merge = (a: Partial<Item>, b: Partial<Item>): Partial<Item> => ({ ...a, ...b, ...((a.src || b.src) && { src: { ...a.src, ...b.src } }), ...((a.photos || b.photos) && { photos: { ...a.photos, ...b.photos } }) });

export function useDrafts() {
  const { s, act, refresh, say } = useApp(), over = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => edits), fresh = useRef(refresh); fresh.current = refresh;
  const send = useCallback(async (id: string) => {
    const sent = edits[id]; if (!sent) return;
    try { await api('PATCH', `/api/drafts/${id}`, { item: forServer(sent) }); await fresh.current(); } catch { return; } // stays in the browser and goes along with "Add to wardrobe"
    if (edits[id] === sent) forget(id);
  }, []);
  // answers for drafts that are gone are of no use to anyone
  useEffect(() => { const gone = Object.keys(edits).filter(id => !s.drafts.some(d => d.id === id)); if (gone.length) put(Object.fromEntries(Object.entries(edits).filter(([id]) => !gone.includes(id)))); }, [s.drafts]);
  const itemOf = (d: Draft): Partial<Item> => over[d.id] ? merge(d.item, over[d.id]) : d.item;
  const edit = (id: string, p: Partial<Item>) => { put({ ...edits, [id]: merge(edits[id] ?? {}, p) }); clearTimeout(timers.get(id)); timers.set(id, window.setTimeout(() => send(id), 900)); };
  const accept = async (d: Draft, o: { into?: string; quiet?: boolean; extra?: Partial<Item> } = {}) => {
    const p = merge(edits[d.id] ?? {}, o.extra ?? {}); clearTimeout(timers.get(d.id)); if (o.into) { delete p.name; delete p.type; if (p.src) { const { name: _, type: __, ...src } = p.src; p.src = src; } } // the one that is already there keeps its name
    const r = await act<Item>('POST', `/api/drafts/${d.id}/accept`, { ...(Object.keys(p).length && { item: forServer(p) }), ...(o.into && { into: o.into }) }, o.quiet ? undefined : o.into ? 'Merged' : 'Saved');
    if (r) forget(d.id); return r?.data ?? null;
  };
  const remove = async (d: Draft, text: string | undefined = 'Deleted') => { const r = await act('DELETE', `/api/drafts/${d.id}`, undefined, text); if (r) forget(d.id); return !!r; };
  /** One after the other; stops at the first that is refused, so nothing is skipped unseen. Gives back what is in the wardrobe now. */
  const acceptAll = async (ds: Draft[], left: (n: number) => void) => { const got: Item[] = []; for (const d of ds) { left(ds.length - got.length); const i = await accept(d, { quiet: true }); if (!i) break; got.push(i); } left(0); if (got.length === ds.length) say(`${got.length} saved`); return got; }; // otherwise the reason stays on screen
  return { s, act, say, itemOf, edit, accept, acceptAll, remove };
}

export type D = ReturnType<typeof useDrafts>;
/** The name it gets when nobody types one. */
export const autoName = (i: Partial<Item>) => i.type ? cap(shortName(i as Item)) : '';

/* ---- doubt ---- */
export const has = (i: Partial<Item>, k: string) => { const v = (i as Record<string, unknown>)[k]; return Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== ''; };
/** Fields to ask about: what the server doubts and nobody has answered, plus a type and a name, which nothing can do without. */
export function doubts(d: Draft, i: Partial<Item>): string[] {
  const u = d.unsure.filter(k => (i.src as Record<string, Source> | undefined)?.[k] !== 'you' || !has(i, k)); for (const k of ['name', 'type']) if (!has(i, k) && !u.includes(k)) u.unshift(k);
  const first = ['type', 'name', 'colour', 'brand', 'size']; return [...new Set(u)].sort((a, b) => (first.indexOf(a) + 1 || 9) - (first.indexOf(b) + 1 || 9));
}
/** Doubt about a missing size or brand is worth a question, but it does not stop anything from being added. */
export const complete = (d: Draft, i: Partial<Item>) => d.state === 'ready' && !d.candidates?.length && !!i.name && !!i.type && !doubts(d, i).length;

const WORDS: Record<string, string> = { comp: 'material', fit: 'measurements' };
/** "Check size, brand", or "Check details" when it would be a long list. */
export const toCheck = (u: string[]) => u.length > 2 ? 'Check details' : u.length ? `Check ${u.map(k => WORDS[k] ?? k).join(', ')}` : '';
/** What waits for a person, oldest first: the order stays put while the list gets shorter. */
export const waiting = (drafts: Draft[]) => drafts.filter(d => d.state !== 'working').sort((a, b) => a.created - b.created || a.id.localeCompare(b.id));

/* ---- saving without opening it ---- */
/** Everything it cannot do without is known. */
export const isSaveable = (d: Draft, i: Partial<Item>) => d.state === 'ready' && !d.candidates?.length && !!i.type;
/** Why it should not go into the wardrobe without a look. */
export function findReasonNotToSave(d: Draft, i: Partial<Item>, own: Item[]): string | null {
  const notes = (d.notes ?? []).join(' '); if (/\b(return|returned|refund|refunded|sent back|cancelled)\b/i.test(notes)) return /cancel/i.test(notes) ? 'Cancelled' : 'Returned';
  if (d.state === 'failed') return 'Failed'; if (/not (be )?(clothing|clothes|something to wear)/i.test(notes)) return 'Not clothing'; if (!i.type) return 'No type'; return twin(i, own)?.sure ? 'Duplicate' : null;
}
/** Goes along with "Save all". An order says little about colour or cloth, so doubt about those only stops what comes from a photo or a shop page. */
export const isReadyToSave = (d: Draft, i: Partial<Item>, own: Item[]) => isSaveable(d, i) && !findReasonNotToSave(d, i, own) && (d.from === 'mail' || d.from === 'receipt' ? !!i.name : complete(d, i));

const SOURCES: Record<Draft['from'], string> = { photos: 'Photo', code: 'Barcode', link: 'Shop link', mail: 'Order email', receipt: 'Receipt' };
/** Where it comes from: "2 photos", "Order email, Zara, 12 Dec". */
export function nameSource(d: Draft, i: Partial<Item>) {
  const p = i.photos ?? {}, n = [p.front, p.back, p.texture, p.label].filter(Boolean).length; if (d.from === 'photos') return n > 1 ? `${n} photos` : 'Photo';
  return [SOURCES[d.from], i.store ?? i.brand, d.orderedAt && date(d.orderedAt)].filter(Boolean).join(', ');
}

/* ---- already there? ---- */
export interface Twin { item: Item; sure: boolean }
export function twin(i: Partial<Item>, own: Item[]): Twin | null {
  const t = (v?: string) => (v ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); if (!i.type) return null;
  const me = { ...i, comp: i.comp ?? [], hex: i.hex ?? '#8a8d94' } as Item, pool = own.filter(o => !o.sample);
  const code = t(i.code) && pool.find(o => t(o.code) === t(i.code)); if (code) return { item: code, sure: true };
  const near = (o: Item) => Math.abs(hsl(o.hex).l - hsl(me.hex).l) < .12 && family(o.hex) === family(me.hex);
  const same = t(i.name) && t(i.brand) && pool.find(o => t(o.name) === t(i.name) && t(o.brand) === t(i.brand) && near(o)); if (same) return { item: same, sure: true };
  if (!i.hex || slot(me) === 'base') return null;
  const alike = pool.find(o => similar(o, me) && near(o) && Math.abs(dressy(o) - dressy(me)) < .5 && (!i.brand || !o.brand || t(i.brand) === t(o.brand))); return alike ? { item: alike, sure: false } : null;
}

/* ---- where things came from ---- */
const FROM: Record<Source, string> = { label: 'From the label', shop: 'From the shop page', order: 'From the order', receipt: 'From the receipt', photo: 'From the photo', you: 'From you', guess: 'A guess' };
export const compWords = (i: Partial<Item>) => list([...(i.comp ?? [])].sort((a, b) => b.pct - a.pct).map(c => `${c.pct}% ${c.fibre}`));
/** Fibre content counts only when someone read it: a label, a shop page, an order, or the person. */
export const compKnown = (i: Partial<Item>) => !!i.comp?.length && !!i.src?.comp && !['photo', 'guess'].includes(i.src.comp);
/** Everything settled, one sentence per source: "From the label: 100% cotton, size M, machine wash at 30°." */
export function settled(i: Partial<Item>, open: string[]): { from: string; what: string }[] {
  const by = new Map<Source, string[]>(), add = (k: keyof Item['src'], t: string | undefined | false, d: Source = 'photo') => { if (!t || open.includes(k)) return; const s = i.src?.[k] ?? d; by.set(s, [...by.get(s) ?? [], t]); };
  add('brand', i.brand); add('colour', i.colour?.toLowerCase()); if (i.pattern && i.pattern !== 'plain') add('colour', { stripe: 'striped', check: 'checked', print: 'printed', colourblock: 'colour block' }[i.pattern]);
  if (compKnown(i)) add('comp', compWords(i)); add('size', i.size && `size ${i.size}`, 'label'); if (i.care) add('care', careWords(i as Item)[0]?.toLowerCase(), 'label');
  add('price', i.price !== undefined && money(i.price, i.currency), 'order'); add('code', i.code && `code ${i.code}`, 'label'); if (i.fit && Object.keys(i.fit).length) add('fit', 'its measurements', 'shop');
  return (['label', 'shop', 'order', 'receipt', 'photo', 'you', 'guess'] as Source[]).filter(s => by.has(s)).map(s => ({ from: FROM[s], what: by.get(s)!.join(', ') }));
}
