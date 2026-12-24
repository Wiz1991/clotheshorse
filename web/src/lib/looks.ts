// Whole outfits: what one is called, whether it can be worn now, and which ones a piece goes with.
import { ctxOf, kindOf, look, OCCASIONS, outfitOf, outfits, slot, stylesOf, upper, where, type Outfit } from '../../../shared/logic.ts';
import type { Item, Occasion, SavedOutfit, Slot, State } from '../../../shared/types.ts';
import { cap, n } from './words.ts';

export interface Look {
  items: Item[];
  occ: Occasion;
  /** how often it was worn in the last 60 days */
  worn?: number;
  saved?: SavedOutfit;
}
/** Pieces that cannot be put on now, because they are in the laundry or away. */
export const notReady = (items: Item[], s: Pick<State, 'now' | 'settings'>) =>
  items.filter(item => where(item, s.now, s.settings).k !== 'ready');
const isWet = (item: Item, s: Pick<State, 'now' | 'settings'>) =>
  ['basket', 'washing', 'drying'].includes(where(item, s.now, s.settings).k);
/** "All clean", "Slim jeans in laundry", "2 in laundry". */
export function lookState(items: Item[], s: Pick<State, 'now' | 'settings'>): string {
  const missing = notReady(items, s);
  if (!missing.length) return 'All clean';
  const place = missing.every(item => isWet(item, s)) ? 'in laundry' : 'not here';
  return missing.length === 1 ? `${missing[0].name} ${place}` : `${missing.length} ${place}`;
}
/** The style most of its pieces belong to. */
export function styleOf(items: Item[]): Occasion {
  const votes = (occ: Occasion) => items.filter(item => stylesOf(item).includes(occ)).length;
  return [...OCCASIONS].sort((a, b) => votes(b) - votes(a))[0];
}
export const sameLook = (a: string[], b: string[]) => a.length === b.length && a.every(id => b.includes(id));

/** Outfits with this piece that were really worn, the most worn one first. */
function wornWith(s: State, item: Item): Look[] {
  const byId = new Map(s.items.map(i => [i.id, i]));
  const found = new Map<string, Look>();
  for (const day of s.log) {
    const items = day.ids.flatMap(id => byId.get(id) ?? []);
    if (!day.ids.includes(item.id) || items.length < 2) continue;
    const key = look(outfitOf(items));
    const had = found.get(key);
    if (had) had.worn!++;
    else found.set(key, { items, occ: day.occ, worn: 1 });
  }
  return [...found.values()].filter(x => upper(outfitOf(x.items))).sort((a, b) => b.worn! - a.worn!);
}
/** New outfits for one style that really differ: next to this piece, at most one other is the same. The weather outside does not matter here, and a coat is only shown with a coat. */
function newWith(s: State, item: Item, occ: Occasion, count: number, had: Set<string>): Look[] {
  const own = slot(item);
  const temp = own === 'outer' ? 8 : ['shorts', 'sandal'].includes(item.type) ? 24 : 16;
  const ctx = { ...ctxOf(s, occ), temp, rain: false, log: undefined };
  const lock = { ...(own !== 'outer' && { outer: null }), ...(own !== 'extra' && { extra: null }), [own]: item };
  const items = s.items.filter(i => i.status !== 'away');
  const shared = (a: Outfit, b: Outfit) => (['mid', 'top', 'full', 'bottom', 'shoes'] as Slot[]).filter(k => k !== own && a[k] && a[k] === b[k]).length;
  const found: Outfit[] = [];
  while (found.length < count) {
    const ban = (o: Outfit) => had.has(look(o)) || found.some(other => shared(o, other) > (o.full ? 0 : 1));
    const [next] = outfits(items, ctx, { n: 1, lock, ban });
    if (!next) break;
    found.push(next.o);
  }
  return found.map(o => ({ items: Object.values(o), occ }));
}
/** What a piece goes with: worn outfits first, then new ones, each style in turn. */
export function goesWith(s: State, item: Item, count = 4): Look[] {
  const worn = wornWith(s, item).slice(0, count - 1);
  const had = new Set(worn.map(x => look(outfitOf(x.items))));
  const styles = stylesOf(item).map(occ => newWith(s, item, occ, 2, had));
  const rest = [0, 1].flatMap(turn => styles.flatMap(list => list[turn] ?? []));
  const seen = new Set<string>();
  const fresh = rest.filter(x => {
    const key = look(outfitOf(x.items));
    return !seen.has(key) && !!seen.add(key);
  });
  return [...worn, ...fresh].slice(0, count);
}
/** "Worn 52 times, 2 since washing". */
export const wornText = (item: Item) =>
  !item.total ? 'Never worn' : `Worn ${n(item.total, 'time')}${item.wears ? `, ${item.wears} since washing` : ''}`;
/** What to call an outfit before somebody gives it a name. */
export const lookName = (items: Item[]) => { const main = upper(outfitOf(items)) ?? items[0]; return cap(kindOf(main)); };
