// What to wear, and what has to be washed for it. The choices of this session (style, swaps) live here,
// so Today and the wall agree and nothing is lost by visiting another screen. A new day starts clean.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Item, Occasion, Plan, Slot, State, Trip } from '../../../shared/types.ts';
import { DAY, HOUR, OCC, OCCASIONS, SLOTS, after, answer, availability, ctxOf, isWorn, loadOf, look, outfits, pieces, resting, slot, upcoming, upper, washTasks, wday, weatherAt, where, type Answer, type Ctx, type LoadKey, type Outfit, type Planned, type Scored, washOn } from '../../../shared/logic.ts';
import { drying, washes, type Wash } from '../../../shared/washing.ts';
import { api } from '../lib/api.ts';

export { look, wday };

type Ids = Partial<Record<Slot, string | null>>;
export interface Session {
  day: string; occ: Occasion | null; planId: string | null; /** looking at the clothes for at home while being out */ home?: boolean;
  lock: Ids;                 // pieces the person chose (null: leave that slot out); they survive a shuffle
  seen: string[];            // looks already shown for this question
  pin: { o: Ids; temp: number; rain: boolean } | null; // what is on screen, so a background refresh never swaps it under a finger
}
export const fresh = (day: string): Session => ({ day, occ: null, planId: null, lock: {}, seen: [], pin: null });
let cur = fresh(''); const subs = new Set<() => void>();
const choose = (p: Partial<Session>) => { cur = { ...cur, ...p }; subs.forEach(f => f()); };
/** A different question: start the row of suggestions again. */
export const restart = (p: Partial<Session> = {}) => choose({ lock: {}, seen: [], pin: null, ...p });
/** Back to what is on, once it has been saved. Somebody who tapped something else in the meantime stays there. */
export const done = (c: Session) => { if (cur.occ === c.occ && cur.planId === c.planId && !!cur.home === !!c.home) restart({ occ: null, planId: null, home: false }); };
function useSession(day: string) {
  const c = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => cur), clean = useMemo(() => fresh(day), [day]);
  useEffect(() => { if (cur.day !== day) choose(fresh(day)); }, [day]);
  return c.day === day ? c : clean;
}

/** What this weekday usually is, from what was worn on it. Only a clear habit counts. */
export function usualOcc(log: State['log'], at: number): Occasion {
  const same = log.filter(l => new Date(l.at).getDay() === new Date(at).getDay()), n = (o: Occasion) => same.filter(l => l.occ === o).length;
  const top = [...OCCASIONS].sort((a, b) => n(b) - n(a))[0];
  return n(top) >= 2 && n(top) > same.length / 2 ? top : 'casual';
}
export const awayNow = (s: State): Trip | null => s.trips.find(t => t.state === 'away' && s.now < t.from + (t.days + 1) * DAY) ?? null;
/** On a trip only the suitcase counts. */
const suitcase = (items: Item[], t: Trip) => items.map((i): Item => !t.packed.includes(i.id) ? { ...i, status: 'away' } : i.status === 'packed' ? { ...i, status: 'ready' } : i);
const idsOf = (o: Outfit): Ids => Object.fromEntries(SLOTS.filter(k => o[k]).map(k => [k, o[k]!.id]));
/** Pieces promised to a plan soon, which one more wear would use up. */
export function keptBack(s: State, up: Planned[], until: number, except?: string) {
  const m = new Map<string, Plan>();
  for (const p of up) if (p.plan.id !== except && p.plan.at > s.now && p.plan.at < until + 4 * DAY) for (const x of p.reserve) if (!m.has(x)) m.set(x, p.plan);
  return m;
}

export interface Suggestion {
  o: Outfit | null; ctx: Ctx; known: boolean; items: Item[]; ready: Scored[]; a: Answer; kept: Map<string, Plan>;
  planned: Planned | null; today: Planned[]; trip: Trip | null; locks: Item[]; needs: Item[];
}
/** What is on now was worn today. What goes to the laundry after it is no choice for a second outfit, unless it was marked to wear again. */
const onBody = (s: State, items: Item[]) => { const w = s.wearing, on = new Set(w?.ids.filter(x => !s.again.includes(x))); return { spent: new Set(items.filter(i => on.has(i.id) && after(i) === 'laundry').map(i => i.id)), items: on.size ? items.map(i => on.has(i.id) ? { ...i, last: w!.since } : i) : items, log: w ? [...s.log, { id: 'now', at: w.since, ids: w.ids, occ: w.occ }] : s.log }; };
export function suggest(s: State, up: Planned[], c: Session): Suggestion {
  const trip = awayNow(s), { items, spent, log } = onBody(s, trip ? suitcase(s.items, trip) : s.items), byId = new Map(items.map(i => [i.id, i]));
  const today = up.filter(p => wday(p.plan.at) === wday(s.now));
  const planned = c.occ ? null : (c.planId ? today.find(p => p.plan.id === c.planId) : today.find(p => p.plan.at < s.now + 4 * HOUR)) ?? null;
  const occ = c.occ ?? planned?.plan.occ ?? (trip ? trip.acts[Math.floor((s.now - trip.from) / DAY)] : undefined) ?? usualOcc(s.log, s.now);
  const at = planned && planned.plan.at > s.now ? planned.plan.at : undefined;
  const given = planned ? planned.plan : trip ?? undefined;
  const ctx = { ...ctxOf(s, occ, at, given), log }, known = weatherAt(s, at ?? s.now, given).known;
  const can = (i?: Item | null): i is Item => !!i && availability(i, at ?? s.now, s.now, s.settings).k === 'yes';
  const lock: Partial<Record<Slot, Item | null>> = {};
  for (const k of Object.keys(c.lock) as Slot[]) { const v = c.lock[k], i = v ? byId.get(v) : null; if (v === null) lock[k] = null; else if (can(i)) lock[k] = i; }
  const locks = Object.values(lock).filter((i): i is Item => !!i), hand = Object.keys(lock).length > 0;

  const kept = trip ? new Map<string, Plan>() : keptBack(s, up, at ?? s.now, planned?.plan.id), opts = { n: 12, lock };
  let a: Answer;
  if (planned && !trip && !hand) { const p = planned.pick; a = p && pieces(p.o).every(can) ? { ...planned.answer, ready: [p, ...planned.answer.ready.filter(r => look(r.o) !== look(p.o))] } : planned.answer; }
  else {
    const free = (all: Item[], ...no: { has(x: string): boolean }[]) => all.filter(i => locks.includes(i) || !no.some(n => n.has(i.id)));
    a = answer(free(items, kept, spent), ctx, opts);
    if (!a.ready.length && kept.size) a = answer(free(items, spent), ctx, opts); // better a piece kept for a plan than nothing
    if (!a.ready.length && spent.size) a = answer(items, ctx, opts);
  }
  // passed over before, unless nothing else is left
  const refused = resting(s), rest = a.ready.filter(r => !refused(r.o)); if (rest.length && rest.length < a.ready.length && !hand) a = { ...a, ready: rest };
  // going out again: not the outfit that is on already
  const on = s.wearing ? look(Object.fromEntries(s.wearing.ids.map(x => byId.get(x)).filter((i): i is Item => !!i).map(i => [slot(i), i]))) : '', seen = on ? [...c.seen, on] : c.seen;
  // keep what is on screen unless a piece went into the wash or the weather really changed
  let shown: Outfit | null = null;
  if (c.pin && (hand || Math.abs(c.pin.temp - ctx.temp) < 3 && c.pin.rain === ctx.rain)) { const o: Outfit = {}; let ok = true; for (const k of Object.keys(c.pin.o) as Slot[]) { const x = c.pin.o[k]; if (!x) continue; const i = byId.get(x); if (can(i)) o[k] = i; else ok = false; } if (ok && upper(o) && (hand || look(o) !== on)) shown = o; }
  const o = shown ?? (a.ready.find(r => !seen.includes(look(r.o))) ?? a.ready[0])?.o ?? a.wash?.outfit.o ?? null;
  return { o, ctx, known, items, ready: a.ready, a, kept, planned, today, trip, locks, needs: o ? pieces(o).filter(i => !can(i)) : [] };
}
export function useSuggestion(s: State) {
  const c = useSession(wday(s.now)), up = useMemo(() => upcoming(s), [s]), g = useMemo(() => suggest(s, up, c), [s, up, c]);
  useEffect(() => { if (!c.pin && g.o && !g.needs.length && cur.day === c.day) choose({ pin: { o: idsOf(g.o), temp: g.ctx.temp, rain: g.ctx.rain } }); }, [c, g]);
  return { ...g, c, up };
}
/** The next best outfit of the same style. Says so when the row starts again or when there is only one. */
export function another(g: Suggestion & { c: Session }): string | null {
  const now = g.o ? look(g.o) : '', others = g.ready.filter(r => look(r.o) !== now), left = others.filter(r => !g.c.seen.includes(look(r.o)));
  if (!others.length) return 'No other outfit';
  choose({ pin: null, seen: left.length ? [...g.c.seen, now] : [now] });
  return left.length ? null : 'Back to the first';
}
/** Change exactly one piece, leave the rest as it is on screen. */
export function swap(g: Suggestion & { c: Session }, k: Slot, id: string | null) {
  choose({ lock: { ...g.c.lock, [k]: id }, pin: { o: { ...(g.o ? idsOf(g.o) : {}), [k]: id }, temp: g.ctx.temp, rain: g.ctx.rain } });
}

/** Remembers that an outfit was passed over. Without a connection that is lost, and the next one shows all the same. */
export const passOver = (o: Outfit) => { void api('POST', '/api/skip', { ids: pieces(o).map(i => i.id) }).catch(() => {}); };

/* ---------- when nothing works ---------- */
export interface Nothing { title: string; start?: Item[]; link?: [href: string, label: string] }
const NEED: Partial<Record<Slot, string>> = { top: 'top', bottom: 'bottoms', shoes: 'shoes' };
export function whyNothing(s: State, g: Pick<Suggestion, 'items' | 'ctx' | 'a' | 'locks' | 'trip'>, say: (t: number) => string): Nothing {
  const { items, ctx, a } = g, at = ctx.at ?? s.now, trip: Nothing['link'] = g.trip ? ['#trip-' + g.trip.id, 'Open trip'] : undefined;
  if (!items.length) return { title: 'No clothes yet', link: ['#add', 'Add clothes'] };
  if (g.trip && !items.some(i => g.trip!.packed.includes(i.id))) return { title: 'Nothing packed', link: trip };
  // `missing`: nothing for this occasion, clean or not. That is either not owned at all, or owned but not right for it
  const bare = a.missing.filter(k => !items.some(i => slot(i) === k && !i.home)), names = (l: Slot[]) => l.map(k => NEED[k]!).join(' or ');
  if (bare.length) return { title: `No ${names(bare)} yet`, link: ['#add', 'Add clothes'] };
  if (g.locks.length) return { title: 'No match' };
  if (a.missing.length) return { title: `No ${names(a.missing)} for ${OCC[ctx.occ].label.toLowerCase()}`, link: ['#add', 'Add clothes'] };
  const av = new Map(items.map(i => [i.id, availability(i, at, s.now, s.settings)])), soon = outfits(items, ctx, { n: 1, usable: i => av.get(i.id)!.k !== 'no' || !!av.get(i.id)!.from })[0];
  if (!soon) return { title: 'Nothing clean', link: trip ?? ['#wardrobe', 'Wardrobe'] };
  const wait = pieces(soon.o).filter(i => av.get(i.id)!.k !== 'yes'), start = wait.filter(i => i.status === 'basket');
  return { title: `Nothing clean until ${say(Math.max(...wait.map(i => av.get(i.id)!.from ?? s.now)))}`, start: [...start, ...mates(items, start)] };
}

/* ---------- what has to be washed, for what ---------- */
export interface WashJob { items: Item[]; more: Item[]; by: number; title: string; at: number; link: string; must: boolean }
/** Deadlines from plans and trips, one per machine: a white shirt and black jeans are two jobs. Each piece appears once, for the first thing that needs it. `more`: what is in the basket and belongs in the same load. */
export function washJobs(s: State, up: Planned[], within: number): WashJob[] {
  const taken = new Set<string>(), out: WashJob[] = [], bag = awayNow(s)?.packed, here = bag ? s.items.filter(i => bag.includes(i.id)) : s.items; // away: what hangs at home cannot be washed
  for (const t of washTasks(s, 10, up)) for (const l of new Set(t.items.map(loadOf))) {
    if (t.by > s.now + within) continue;
    const items = t.items.filter(i => loadOf(i) === l && i.status === 'basket' && !taken.has(i.id) && (!bag || bag.includes(i.id))); if (!items.length) continue;
    const more = mates(here, items).filter(i => !taken.has(i.id)); [...items, ...more].forEach(i => taken.add(i.id));
    out.push({ ...t, items, more });
  }
  return out;
}
/** Nobody runs a machine for one shirt: the rest of that load in the basket goes with it. */
export function mates(all: Item[], items: Item[]) { const l = new Set<LoadKey>(items.map(loadOf)), have = new Set(items.map(i => i.id)); return l.has('clean') ? [] : all.filter(i => i.status === 'basket' && !have.has(i.id) && l.has(loadOf(i))); }

/* ---------- at home ---------- */
/** What is worn at home, on or in the laundry. */
export function atHome(s: State) { const on = s.day.findLast(o => o.home && !o.end && wday(o.at) === wday(s.now)); return { on, items: [...new Set([...on?.ids ?? [], ...s.settings.homeSet])].map(x => s.items.find(i => i.id === x)).filter((i): i is Item => !!i) }; }

/* ---------- the pile and the loads ---------- */
/** Everything on the worn pile, last worn first. What is being worn right now is not on it. Today and Laundry show the same list. */
export const pileOf = (s: State) => { const on = new Set(s.day.filter(o => !o.end).flatMap(o => o.ids.filter(x => !o.did[x]))); return s.items.filter(i => isWorn(i, s.now, s.settings) && !on.has(i.id)).sort((a, b) => (b.last ?? 0) - (a.last ?? 0)); };
type Act = ReturnType<typeof import('../lib/store.tsx').useApp>['act'];
/** Start a load. What is wiped clean needs no machine and is done at once. */
export const startLoad = (act: Act, w: Pick<Wash, 'k' | 'items' | 'set'>, minutesAgo = 0) => { const ids = w.items.map(i => i.id); return w.k === 'wipe' ? act('POST', '/api/laundry/dry', { ids }, 'Clean')
  : act('POST', '/api/laundry/start', { ids, ...(minutesAgo && { minutesAgo }), ...(w.set?.programme.minutes && { minutes: w.set.programme.minutes }) }, w.k === 'clean' ? 'At the cleaner' : 'Washing'); };
export interface Due { by: number; for: string }
/** By when each piece has to be in the machine. The cleaner needs days and the machine hours, so every piece has its own deadline. */
export function dues(s: State, up: Planned[], within = 10 * DAY): Map<string, Due> { const due = new Map<string, Due>(); for (const t of washTasks(s, 10, up)) for (const i of t.items) { const by = availability(i, t.at, s.now, s.settings).by ?? t.by; if (!due.has(i.id) && (by < s.now + within || (washOn(by, s.now, s.settings.washDays) ?? Infinity) < s.now + within)) due.set(i.id, { by, for: t.title }); } return due; }
export interface Load { w: Wash; due?: Due }
/** What is in the laundry, sorted into washes for this machine, the urgent one first. Laundry, Today and the wall show the same. */
export function loadsOf(s: State, due: Map<string, Due>, items = s.items.filter(i => where(i, s.now, s.settings).k === 'basket')): Load[] {
  const by = (i: Item) => due.get(i.id)?.by ?? Infinity, first = [...items].sort((a, b) => (by(a) === by(b) ? 0 : by(a) - by(b)));
  return washes(first, s.machine, s.settings).map(w => ({ w, due: w.items.map(i => due.get(i.id)).filter(d => !!d).sort((a, b) => a.by - b.by)[0] })).sort((a, b) => (a.due?.by ?? Infinity) - (b.due?.by ?? Infinity) || b.w.items.length - a.w.items.length);
}
export interface Run { id: string; items: Item[]; w: Wash; name: string; k: 'washing' | 'drying'; /** the machine is done and nobody has emptied it */ full: boolean }
/** What is in the machine and what is drying, one entry for each wash, the oldest first. */
export function runsOf(s: State, now = s.now): Run[] {
  const at = (i: Item) => where(i, now, s.settings).k, wet = s.items.filter(i => ['washing', 'drying'].includes(at(i)));
  return [...Map.groupBy(wet, i => i.load ?? String(i.washAt))].sort((a, b) => a[1][0].washAt! - b[1][0].washAt!).map(([id, items]) => { const all = washes(items, s.machine, s.settings), w = all[0], k = items.some(i => at(i) === 'washing') ? 'washing' as const : 'drying' as const; return { id, items, w: all.length > 1 ? { ...w, items, ...drying(items, s.settings) } : w, name: all.length > 1 ? 'Mixed' : w.name.replace(/ \d+$/, ''), k, full: k === 'drying' && !s.emptied?.includes(id) }; });
}
