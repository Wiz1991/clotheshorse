// The two choosers of Today and the wall: another piece for one slot, and the clothes for at home.
import { useContext, useMemo, useState, type ReactNode } from 'react';
import type { Item, Slot } from '../../../shared/types.ts';
import { SLOT_NAMES, availability, forOcc, score, slot, usedBy, where, type Ctx, type Outfit } from '../../../shared/logic.ts';
import { date, statusText } from '../lib/words.ts';
import { useApp } from '../lib/store.tsx';
import { Empty, Flag, Icon, InPlace, Pic, Sheet } from './kit.tsx';
import { ToLaundry, href } from './Pieces.tsx';
import { atHome } from './suggest.ts';
import { Button } from './shadcn/button.tsx';

/** An outfit is complete without these. */
export const OPTIONAL: Slot[] = ['outer', 'mid', 'extra'];
const GRID = 'grid grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-4';
/** A product box that is chosen with a tap. Without `pick` it is only shown: not available now. */
function Choice({ i, on, line, pick }: { i: Item; on?: boolean; line: string; pick?: () => void }) {
  const body = <><span className="relative mb-2 grid aspect-[4/5] place-items-center overflow-hidden bg-tile"><Pic item={i} w={480} alt="" className={'size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0' + (pick ? '' : ' opacity-40')} />{pick ? on && <span className="absolute top-2 left-2 grid size-7 place-items-center rounded-full bg-neutral-900 text-white"><Icon k="ok" size={16} /></span> : <Flag item={i} />}</span>
    <span className="block truncate text-sm">{i.name}</span><span className="block truncate text-[13px] text-muted-foreground">{line}</span></>;
  return pick ? <button type="button" aria-pressed={!!on} onClick={pick} className="block w-full text-left">{body}</button> : <div>{body}</div>;
}

/** Beside an outfit there is room for three, in a dialog for more. */
const useGrid = () => useContext(InPlace) ? 'grid grid-cols-3 gap-x-2 gap-y-4' : GRID;
/** What else there is to do with the piece that is on: its page, the laundry, and without it. */
const Foot = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap gap-2 empty:hidden">{children}</div>;
const Details = ({ i }: { i: Item }) => <Button asChild variant="outline"><a href={href(i)}>Details</a></Button>;
/** Every piece for one slot, best with the rest of the outfit first, and apart from them what cannot be worn now. */
export function useChoices(k: Slot | undefined, o: Outfit, ctx: Ctx, items: Item[]) {
  const { s } = useApp(), at = ctx.at ?? ctx.now;
  return useMemo(() => {
    if (!k) return { ready: [], not: [], used: usedBy(s, at) };
    const used = usedBy(s, at), all = items.filter(i => slot(i) === k && forOcc(i, ctx.occ)), ok = (i: Item) => i.id === o[k]?.id || availability(i, at, ctx.now, s.settings, used.get(i.id)?.end).k === 'yes', v = new Map(all.map(i => [i.id, score({ ...o, [k]: i }, ctx)]));
    const best = (a: Item, b: Item) => +(b.id === o[k]?.id) - +(a.id === o[k]?.id) || v.get(b.id)! - v.get(a.id)!;
    return { ready: all.filter(ok).sort(best), not: all.filter(i => !ok(i)).sort(best), used };
  }, [items, k, o, ctx, at, s]);
}
/** `set(null)` leaves the slot empty. */
export function SwapSheet({ k, o, ctx, items, kept, set, close }: { k: Slot; o: Outfit; ctx: Ctx; items: Item[]; kept?: Map<string, { title: string; at: number }>; set: (id: string | null) => void; close: () => void }) {
  const { s } = useApp(), now = o[k], { ready, not, used } = useChoices(k, o, ctx, items), GRID = useGrid(), tablet = s.role === 'tablet';
  const pick = (id: string | null) => { if (id !== (now?.id ?? null)) set(id); close(); }, line = (i: Item) => kept?.has(i.id) ? `Planned ${date(kept.get(i.id)!.at)}` : statusText(i, s.settings) || i.colour;
  return <Sheet title={SLOT_NAMES[k]} close={close} wide>
    {now && <Foot>{!tablet && <Details i={now} />}{OPTIONAL.includes(k) && <Button variant="outline" onClick={() => pick(null)}>Take off</Button>}</Foot>}
    {ready.length > 0 && <div className={GRID}>{ready.map(i => <Choice key={i.id} i={i} on={i.id === now?.id} line={line(i)} pick={() => pick(i.id)} />)}</div>}
    {not.length > 0 && <section><h3 className="mb-3 text-sm font-medium">Not available</h3><div className={GRID}>{not.map(i => <Choice key={i.id} i={i} line={used.has(i.id) ? 'Worn' : statusText(i, s.settings)} />)}</div></section>}
    {!ready.length && !not.length && <Empty title="Nothing here" />}
  </Sheet>;
}

const SOFT = ['sweats', 'sleepwear', 'tee', 'hoodie', 'leggings', 'shorts', 'cardigan', 'knit'];
const cosy = (i: Item) => i.home ? 0 : SOFT.includes(i.type) && !i.sport ? 1 + SOFT.indexOf(i.type) : 50;
/** What could be worn at home in the place of `now`, or on top of the rest, and the ways to say so. */
export function useHomeChoices(now: Item | undefined, close: () => void) {
  const { s, act } = useApp(), have = atHome(s).items.map(i => i.id), k = now && slot(now), wet = (i: Item) => where(i, s.now, s.settings).k !== 'ready';
  const all = useMemo(() => s.items.filter(i => (now ? i.id === now.id || slot(i) === k && !have.includes(i.id) : !have.includes(i.id) && slot(i) !== 'extra') && i.status !== 'away' && i.status !== 'packed').sort((a, b) => +(b.id === now?.id) - +(a.id === now?.id) || (now ? +(b.type === now.type) - +(a.type === now.type) : 0) || cosy(a) - cosy(b)), [s.items]), clean = all.filter(i => !wet(i) || i.id === now?.id), not = all.filter(i => wet(i) && i.id !== now?.id);
  const pick = async (i: Item) => { close(); if (i.id !== now?.id) await act('POST', '/api/home', { add: i.id }, 'At home'); }, off = async () => { close(); const rest = have.filter(x => x !== now!.id); await act('POST', '/api/home', { ids: rest.filter(x => { const i = s.items.find(y => y.id === x); return i && !wet(i); }), set: rest }, 'At home'); };
  return { all, clean, not, pick, off: now && have.length > 1 ? off : undefined };
}
/** One piece for at home: a tap is enough. */
export function HomePick({ now, close }: { now?: Item; close: () => void }) {
  const { s } = useApp(), { on } = atHome(s), k = now && slot(now), { all, clean, not, pick, off } = useHomeChoices(now, close), GRID = useGrid();
  return <Sheet title={k ? SLOT_NAMES[k] : 'Add'} close={close} wide>
    {now && <Foot>{s.role !== 'tablet' && <Details i={now} />}{!s.wearing && on?.ids.includes(now.id) && !on.did[now.id] && <ToLaundry i={now} outing={on.id} size="default" then={close} />}{off && <Button variant="outline" onClick={off}>Take off</Button>}</Foot>}
    {clean.length > 0 && <div className={GRID}>{clean.map(i => <Choice key={i.id} i={i} on={i.id === now?.id} line={statusText(i, s.settings) || i.colour} pick={() => pick(i)} />)}</div>}
    {not.length > 0 && <section><h3 className="mb-3 text-sm font-medium">Not available</h3><div className={GRID}>{not.map(i => <Choice key={i.id} i={i} line={statusText(i, s.settings)} />)}</div></section>}
    {!all.length && <Empty title="Nothing here" />}
  </Sheet>;
}
/** What is worn at home, from now on until it is changed. */
export function HomeSheet({ close }: { close: () => void }) {
  const { s, act } = useApp(), was = atHome(s).items.map(i => i.id), [on, set] = useState(was), [wet] = useState(() => new Set(atHome(s).items.filter(i => where(i, s.now, s.settings).k !== 'ready').map(i => i.id))) /* stays part of it, in the laundry, unless somebody taps it on again */, [touched, touch] = useState<string[]>([]), [busy, wait] = useState(false), rank = (i: Item) => was.includes(i.id) ? 0 : i.home ? 1 : SOFT.includes(i.type) ? 2 + SOFT.indexOf(i.type) : 99;
  const all = useMemo(() => s.items.filter(i => slot(i) !== 'extra' && i.status !== 'away' && i.status !== 'packed').sort((a, b) => rank(a) - rank(b)), [s.items]);
  const save = async () => { wait(true); if (await act('POST', '/api/home', { ids: on.filter(x => !wet.has(x) || touched.includes(x)), set: on }, 'At home')) close(); else wait(false); };
  return <Sheet title="At home" close={close} wide>{all.length ? <><div className={GRID}>{all.map(i => <Choice key={i.id} i={i} on={on.includes(i.id)} line={statusText(i, s.settings) || i.colour} pick={() => { touch(t => [...t, i.id]); set(on.includes(i.id) ? on.filter(x => x !== i.id) : [...on, i.id].slice(-8)); }} />)}</div>
    <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-background px-5 py-3 max-sm:-bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"><Button variant="outline" onClick={close}>Cancel</Button><Button disabled={busy || !on.length} onClick={save}><Icon k="wardrobe" />Wear</Button></div></> : <Empty title="No clothes yet"><Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button></Empty>}</Sheet>;
}
