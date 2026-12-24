// The day: what is on, what was on, and where each piece goes afterwards.
// Nobody dresses up for a day at home, so that is what the app assumes: the home outfit stays on, day after day, until somebody changes it or goes out.
// Everything here writes, so it belongs inside store.change().

import { after, DAY, look, outfitOf, slot, wday, where } from '../../../shared/logic.ts';
import type { Did, Item, Occasion, Outing, Slot, WearLog } from '../../../shared/types.ts';
import { id, type Store } from '../../core/store.ts';

export const DID = ['again', 'worn', 'basket', 'washing'] as const;
const clean = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined)) as T;
export function dayOf(store: Store) {
  const dry = () => store.settings();
  /** A washed item becomes clean for good: counters reset, nothing left to compute from the clock. */
  const settle = (i: Item): Item =>
    where(i, Date.now(), dry()).fresh
      ? { ...i, status: 'ready', wears: 0, washAt: undefined, load: undefined }
      : i;
  const save = (i: Item) => store.put('item', { ...i, updated: Date.now() });
  const today = () => store.kv<Outing[]>('day') ?? [];
  const setDay = (d: Outing[]) => store.setKv('day', d.length ? d : null);
  const current = (d: Outing[]) => d.findLast(o => !o.end && !o.home);
  const again = (x: string, on: boolean) => {
    const l = store.kv<string[]>('again') ?? [];
    if (on !== l.includes(x)) {
      store.setKv('again', on ? [...l, x].slice(-20) : l.filter(y => y !== x));
    }
  };
  /** Worn today counts once, however many outfits it was part of. */
  const count = (i: Item, at: number): Item => {
    const s = dry();
    const n = settle(i);
    return n.last && wday(n.last) === wday(at) && (n.wears || after(n) === 'wardrobe')
      ? n
      : {
          ...n,
          wears:
            after(n) === 'wardrobe' ? 0 : (where(n, Date.now(), s).fresh ? 0 : n.wears || 0) + 1,
          total: (n.total || 0) + 1,
          last: at,
        };
  };
  /** Where a piece goes after wearing. `told`: the person chose it, so the app learns from it. */
  const put = (o: Outing | null, x: string, to: Did | undefined, told = false) => {
    let i = store.get('item', x);
    if (!i) {
      return;
    }
    const first = !!o && !o.did[x];
    i = o ? count(i, o.at) : settle(i);
    const kind = after(i);
    const d: Did = to ?? (kind === 'laundry' ? 'basket' : 'worn');
    const wash = d === 'basket' || d === 'washing';
    const n: Item = {
      ...i,
      status: d === 'basket' ? 'basket' : d === 'washing' ? 'washing' : 'ready',
      washAt: d === 'washing' ? Date.now() : undefined,
      washMin: undefined,
      load: d === 'washing' ? id('l') : undefined,
    };
    // the same choice twice in a row, against what usually happens to it: from then on it happens by itself
    if (told && first) {
      const e = kind === 'laundry' && !wash ? 1 : kind === 'worn' && wash && i.wears === 1 ? -1 : 0;
      n.swing = e && Math.sign(i.swing ?? 0) === e ? i.swing! + e : e;
      if (Math.abs(n.swing) >= 2) {
        n.after = e > 0 ? 'worn' : 'laundry';
        n.swing = 0;
      }
      if (!n.swing) {
        delete n.swing;
      }
    }
    save(n);
    again(x, d === 'again');
    if (o) {
      o.did = { ...o.did, [x]: d };
    }
  };
  /** Nobody said where this one goes: it goes where it usually goes, unless it was already put in the laundry, in a wash or aside. What was worn at home is not washed by itself. */
  const rest = (o: Outing, x: string) => {
    const i = store.get('item', x);
    if (!i) {
      return;
    }
    const k = settle(i).status;
    if (k === 'ready') {
      return put(o, x, o.home && slot(i) !== 'base' && after(i) === 'laundry' ? 'worn' : undefined);
    }
    save(count(i, o.at));
    o.did = { ...o.did, [x]: k === 'basket' || k === 'washing' ? k : 'worn' };
  };
  /** Pieces that leave an outfit again are back where they were: with the outfit they were taken over from, or in the laundry. */
  const release = (d: Outing[], o: Outing, ids: string[]) => {
    for (const x of ids) {
      const was = o.was?.[x];
      const i = was && store.get('item', x);
      if (i && i.status === 'ready') {
        save({ ...i, ...was });
      }
      if (was) {
        delete o.was![x];
      }
      const e = d.findLast(e => e !== o && e.moved?.includes(x));
      if (!e) {
        continue;
      }
      const { [x]: _x, ...did } = e.did;
      e.did = did;
      e.moved = e.moved!.filter(y => y !== x);
      if (!e.moved.length) {
        delete e.moved;
      }
    }
  };
  const finish = (o: Outing, more: Partial<WearLog> = {}) => {
    o.end ??= Date.now();
    if (!o.home) {
      store.addLog({
        ...store.log(o.at).find(l => l.id === 'w' + o.id),
        id: 'w' + o.id,
        at: o.at,
        ids: o.ids,
        occ: o.occ,
        ...more,
      });
    }
  };
  /** Puts pieces on. What somebody has on is not in the laundry, whatever the list says, and not in another outfit of today either. */
  const on = (d: Outing[], o: Outing, ids: string[]) => {
    for (const x of ids) {
      const i = settle(store.need('item', x));
      const from = d.filter(e => e !== o && e.ids.includes(x) && !e.did[x]);
      const wet = i.status === 'basket' || i.status === 'washing';
      if (wet) {
        o.was = {
          ...o.was,
          [x]: {
            status: i.status,
            washAt: i.washAt,
            washMin: i.washMin,
            load: i.load,
            wears: i.wears,
          },
        };
      }
      const n: Item =
        i.status === 'ready'
          ? i
          : {
              ...i,
              status: 'ready',
              wears: i.status === 'washing' ? 0 : i.wears,
              washAt: undefined,
              washMin: undefined,
              load: undefined,
            };
      save(o.home ? count(n, from[0]?.at ?? Date.now()) : from.length ? count(n, from[0].at) : n);
      again(x, false);
      for (const e of from) {
        e.did = { ...e.did, [x]: 'worn' };
        e.moved = [...(e.moved ?? []), x];
      }
    }
  };
  const start = (p: Pick<Outing, 'ids' | 'occ' | 'planId' | 'home'>) => {
    const d = today();
    const o = { id: id('o'), at: Date.now(), ...clean(p), did: {} } as Outing;
    for (const e of d) {
      if (!e.end) {
        finish(e); // the pieces of the last outfit wait for a tap, or for the night
      }
    }
    on(d, o, o.ids);
    setDay([...d, o]);
  };
  /** On a trip that is not over yet, whether or not somebody said that they are back. The screens see it the same way. */
  const away = () =>
    store.all('trip').some(t => t.state === 'away' && Date.now() < t.from + (t.days + 1) * DAY);
  const ready = (x: string) => {
    const i = store.get('item', x);
    return !!i && where(i, Date.now(), dry()).k === 'ready';
  };
  /** Yesterday is over: whatever nobody tapped goes where it usually goes. */
  const close = () => {
    for (const o of today()) {
      for (const x of o.ids) {
        if (!o.did[x]) {
          rest(o, x);
        }
      }
      if (!o.end) {
        finish(o);
      }
    }
    store.setKv('day', null);
  };
  const stale = () => {
    const d = today();
    return d.length > 0 && d.every(o => wday(o.at) !== wday(Date.now()));
  };
  /** At home. With `ids` that is what is worn there from now on, until somebody says something else; without, the usual clothes go on again, as far as they are clean. `set`: what belongs to the home outfit, when some of it is in the laundry. */
  const home = (ids?: string[], set = ids) => {
    if (!ids && away()) {
      return;
    }
    if (stale()) {
      close();
    }
    if (ids) {
      for (const x of ids) {
        store.need('item', x);
      }
      store.setSettings({ homeSet: set! });
    }
    store.setKv('homeAt', Date.now());
    const d = today();
    const last = d.findLast(o => o.home);
    const now = ids ?? store.settings().homeSet.filter(ready);
    if (!last) {
      if (now.length) {
        start({ ids: now, occ: 'casual', home: true });
      } else {
        for (const o of d) {
          if (!o.end) {
            finish(o);
          }
        }
        setDay(d);
      }
      return;
    }
    if (!last.end && !ids) {
      return;
    }
    for (const o of d) {
      if (!o.end && o !== last) {
        finish(o);
      }
    }
    delete last.end; // back in the clothes of this morning
    if (now.length) {
      for (const x of last.ids) {
        if (!now.includes(x) && !last.did[x]) {
          rest(last, x);
        }
      }
      last.ids = now;
      last.did = {};
      on(d, last, now);
    }
    setDay(d);
  };
  /** One more piece at home, in the place of what fills that part of the body. The rest stays, also what is in the laundry. */
  const addHome = (x: string) => {
    const k = slot(store.need('item', x));
    const gives = (y: Slot) =>
      (y === k && k !== 'base') ||
      (k === 'full' && (y === 'top' || y === 'bottom')) ||
      (y === 'full' && (k === 'top' || k === 'bottom'));
    const keep = store.settings().homeSet.filter(y => {
      const i = store.get('item', y);
      return !!i && y !== x && !gives(slot(i));
    });
    const last = today().findLast(o => o.home && !o.end);
    home([...keep.filter(y => ready(y) && !last?.did[y]), x], [...keep, x]);
  };
  const lookOf = (ids: string[]) => look(outfitOf(ids.flatMap(x => store.get('item', x) ?? [])));
  const skips = () => store.kv<Record<string, number[]>>('skips') ?? {};
  const setSkips = (s: Record<string, number[]>) =>
    store.setKv('skips', Object.keys(s).length ? s : null);
  /** Passed over. The same outfit counts once a day, however often it comes round. */
  const skip = (ids: string[], now = Date.now()) => {
    const k = lookOf(ids);
    const s = Object.fromEntries(
      Object.entries(skips()).filter(([, l]) => now - l.at(-1)! < 60 * DAY),
    );
    const l = s[k] ?? [];
    if (k.length > 1 && !l.some(t => wday(t) === wday(now))) {
      setSkips({ ...s, [k]: [...l, now].slice(-2) });
    }
  };
  const wear = (ids: string[], occ: Occasion, planId?: string) => {
    if (stale()) {
      close();
    }
    start({ ids, occ, planId });
    store.setKv('homeAt', null);
    const { [lookOf(ids)]: had, ...left } = skips();
    if (had) {
      setSkips(left);
    }
  };
  /** Another piece in what is on now, without a new outfit. */
  const change = (ids: string[]) => {
    const d = today();
    const now = current(d);
    if (!now) {
      return false;
    }
    on(
      d,
      now,
      ids.filter(x => !now.ids.includes(x)),
    );
    release(
      d,
      now,
      now.ids.filter(x => !ids.includes(x)),
    );
    now.ids = ids;
    now.did = Object.fromEntries(Object.entries(now.did).filter(([x]) => ids.includes(x)));
    setDay(d);
    store.setKv('homeAt', null);
    return true;
  };
  /** Never worn after all: the outfit before it is on again, or the clothes for at home. */
  const cancel = () => {
    const d = today();
    const o = current(d);
    if (!o) {
      return;
    }
    release(d, o, o.ids);
    const before = d.findLast(e => e !== o && !e.home && !!e.end && Math.abs(e.end - o.at) < 2000);
    if (before) {
      delete before.end;
    }
    setDay(d.filter(x => x !== o));
    if (!before) {
      home();
    }
  };
  /** Something clean of the same kind for what went into the laundry at home: rather clothes for at home, then what was not worn for the longest time. */
  const spare = (i: Item, not: string[]) => {
    const rank = (y: Item) =>
      (y.home ? 0 : 4) + (y.type === i.type ? 0 : 2) + (y.wears ? 8 : 0) + (y.sport ? 1 : 0);
    return store
      .all('item')
      .map(settle)
      .filter(
        y =>
          y.id !== i.id &&
          !not.includes(y.id) &&
          ready(y.id) &&
          slot(y) === slot(i) &&
          (y.type === i.type || !!y.home),
      )
      .sort((a, b) => rank(a) - rank(b) || (a.last ?? 0) - (b.last ?? 0))[0];
  };
  /** One tap on one piece, of today's outfits or of anything else that hangs around worn. After the last one of an outfit nobody is outside any more. */
  const piece = (x: string, to: Did, outing?: string) => {
    store.need('item', x);
    const d = today();
    const o =
      d.find(e => e.id === outing && e.ids.includes(x)) ??
      d.findLast(e => e.ids.includes(x)) ??
      null;
    put(o, x, to, true);
    if (o?.home && !o.end && (to === 'basket' || to === 'washing')) {
      const y = spare(store.need('item', x), o.ids);
      if (y) {
        const swap = (l: string[]) => l.map(z => (z === x ? y.id : z));
        const { [x]: _x, ...did } = o.did;
        o.ids = swap(o.ids);
        o.did = did;
        on(d, o, [y.id]);
        store.setSettings({ homeSet: swap(store.settings().homeSet) });
      }
    }
    const back = !!o && !o.home && !o.end && o.ids.every(y => o.did[y] || !store.get('item', y));
    if (back) {
      finish(o!);
    }
    if (o) {
      setDay(d);
    }
    if (back && !current(d)) {
      home();
    }
  };
  /** The day turns at 04:00, and the clothes for at home stay on. */
  const turn = () => {
    const d = today();
    if (
      d.some(o => wday(o.at) === wday(Date.now())) ||
      (!d.length && (away() || !store.settings().homeSet.some(ready)))
    ) {
      return;
    }
    store.change(() => {
      close();
      home();
    });
  };
  /** Deleted things leave today's outfits, the clothes for at home and the saved outfits too. One piece alone is no outfit. */
  const forget = (gone: Set<string>) => {
    for (const o of store.all('outfit')) {
      const ids = o.ids.filter(x => !gone.has(x));
      if (ids.length < 2) {
        store.del('outfit', o.id);
      } else if (ids.length < o.ids.length) {
        store.put('outfit', { ...o, ids });
      }
    }
    const s = Object.entries(skips());
    const kept = s.filter(([k]) => !k.split(',').some(x => gone.has(x)));
    if (kept.length < s.length) {
      setSkips(Object.fromEntries(kept));
    }
    const d = today();
    const set = store.settings().homeSet;
    if (d.some(o => o.ids.some(x => gone.has(x)))) {
      setDay(
        d.map(o => ({ ...o, ids: o.ids.filter(x => !gone.has(x)) })).filter(o => o.ids.length),
      );
    }
    if (set.some(x => gone.has(x))) {
      store.setSettings({ homeSet: set.filter(x => !gone.has(x)) });
    }
  };
  return {
    settle,
    save,
    forget,
    today,
    setDay,
    current,
    away,
    put,
    rest,
    finish,
    skip,
    wear,
    change,
    cancel,
    piece,
    home,
    addHome,
    turn,
  };
}
