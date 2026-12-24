// The few moments worth interrupting someone for. Runs every ten minutes; every notice is taken back as soon as it stops being true.

import {
  answer,
  availability,
  cap,
  ctxOf,
  DAY,
  dryClean,
  HOUR,
  LOADS,
  type LoadKey,
  loadOf,
  OCC,
  outfitName,
  pack,
  upcoming,
  type WashTask,
  washEnd,
  washOn,
  washTasks,
  where,
} from '../../../shared/logic.ts';
import type { Item, Occasion, State } from '../../../shared/types.ts';
import { drying, settingText, washes } from '../../../shared/washing.ts';
import type { Dresser } from '../../core/context.ts';
import { flush, notify, quiet, unnotify } from '../notifications/notifications.ts';
import { dayKey } from './calendar.ts';

/* ---------- words ---------- */
const at0 = (t: number) => new Date(t).setHours(0, 0, 0, 0);
const gap = (t: number, now: number) => Math.round((at0(t) - at0(now)) / DAY);
export const clock = (t: number) =>
  new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
export const onDay = (t: number, now: number) => {
  const g = gap(t, now);
  const d = new Date(t);
  return g <= 0
    ? 'today'
    : g === 1
      ? 'tomorrow'
      : g < 7
        ? 'on ' + d.toLocaleDateString('en-GB', { weekday: 'long' })
        : 'on ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
};
const PROPER =
  /^(Oxford|Chelsea|Breton|Harris|Aran|Fair Isle|Cuban|Hawaiian|Norwegian|Shetland|Panama|Derby|T-)/;
const low = (s: string) => (PROPER.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
/** "white Oxford shirt" */
export const called = (i: Item) => {
  const n = low(i.name);
  const c = low(i.colour ?? '');
  return c && !n.toLowerCase().includes(c.toLowerCase()) ? `${c} ${n}` : n;
};
const list = (a: string[]) =>
  a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const them = (items: Item[]) =>
  items.length > 2 ? `${items.length} things` : list(items.map(i => 'the ' + called(i)));
const one = (items: Item[]) => (items.length === 1 && !/s$/.test(items[0].name) ? 'it' : 'them');

/* ---------- when ---------- */
/** The evening before, at the hour the person chose, kept out of the night. */
export const eveBefore = (t: number, hour: number) => {
  const d = new Date(t);
  d.setDate(d.getDate() - 1);
  d.setHours(Math.max(8, Math.min(21, hour)), 0, 0, 0);
  return d.getTime();
};
type Due = Parameters<typeof notify>[1] & { push?: boolean };
/** Everything that is true right now. Pure, so it can be asked about any moment. */
export function reminders(
  s: State,
  o: { /** the day most washes are started on, while none is chosen */ usual?: number | null } = {},
): Due[] {
  const now = s.now;
  const out: Due[] = [];
  const set = s.settings;
  const away = s.trips.some(t => t.state === 'away');
  if (!away && (s.items.some(i => i.status === 'basket') || s.day.some(o => o.end))) {
    for (const t of washTasks(s, set.washDays.length ? 9 : 6)) {
      out.push(...washFor(s, t));
    }
  }

  /* wet clothes in the machine, a full basket on a wash day */
  if (!away) {
    const loads = new Map<string, Item[]>();
    for (const i of s.items) {
      if (i.status === 'washing' && !dryClean(i)) {
        const k = i.load ?? String(i.washAt);
        (loads.get(k) ?? loads.set(k, []).get(k)!).push(i);
      }
    }
    for (const [k, items] of loads) {
      const w = where(items[0], now, set);
      const end = washEnd(items[0], now);
      if (w.k !== 'drying' || now - end > 10 * HOUR) {
        continue;
      }
      const keys = new Set(items.map(loadOf));
      const kind = keys.size === 1 ? [...keys][0] : null;
      const name =
        kind === 'hand'
          ? 'the hand wash'
          : kind
            ? 'the ' + LOADS[kind].name.toLowerCase()
            : 'the washing';
      const { tumble, hang, flat } = drying(items, set);
      const dryer = tumble.length > 0;
      const rest = [...hang, ...flat];
      out.push({
        key: `hang:${k}`,
        kind: 'wash',
        title: dryer
          ? `Move ${name} to the dryer`
          : kind === 'wool'
            ? 'Lay the wool out to dry'
            : `Hang up ${name}`,
        body: `The wash finished at ${clock(end)}.${dryer && rest.length ? ` Hang ${them(rest)}.` : ''}`,
        link: '#laundry',
        push: true,
      });
    }
    const days = set.washDays.length ? set.washDays : [o.usual];
    if (
      days.includes(new Date(now).getDay()) &&
      new Date(now).getHours() >= 9 &&
      new Date(now).getHours() < 20
    ) {
      const by = new Map<LoadKey, number>();
      for (const i of s.items) {
        if (i.status === 'basket' && !dryClean(i)) {
          by.set(loadOf(i), (by.get(loadOf(i)) ?? 0) + bulk(i));
        }
      }
      const full = [...by]
        .filter(([k, kg]) => k !== 'hand' && kg >= (k === 'wool' ? 1.5 : 3))
        .sort((a, b) => b[1] - a[1])[0];
      if (full) {
        const n = s.items.filter(i => i.status === 'basket' && loadOf(i) === full[0]).length;
        out.push({
          key: `basket:${dayKey(now)}`,
          kind: 'wash',
          title: `${LOADS[full[0]].name} make a full load`,
          body: `${n} things in the basket, and today is ${set.washDays.length ? 'a' : 'your usual'} wash day.`,
          link: '#laundry',
          push: true,
        });
      }
    }
  }

  /* the evening before a trip */
  for (const t of s.trips) {
    if (
      (t.state ?? 'planned') === 'planned' &&
      t.from > now &&
      now >= eveBefore(t.from, set.notifyAt)
    ) {
      const p = pack(s, t);
      const have = new Set(t.packed);
      const left = p.list.filter(i => !have.has(i.id)).length;
      if (!p.list.length || !left) {
        continue;
      }
      out.push({
        key: `pack:${t.id}`,
        kind: 'trip',
        title: `Pack for ${t.place}`,
        body: `${left === p.list.length ? `${left} things` : `${left} of ${p.list.length} things left`}${t.temp !== undefined ? `, ${Math.round(t.temp)}° and ${t.rain ? 'rain' : 'dry'}` : ''}. You leave ${onDay(t.from, now)} at ${clock(t.from)}.`,
        link: `#trip-${t.id}`,
        due: t.from,
        push: true,
      });
    }
  }

  const d = new Date(now);
  const m = d.getHours() * 60 + d.getMinutes();
  if (set.morning && !away && !s.wearing && m >= 450 && m < 660) {
    const x = morning(s);
    if (x) {
      out.push(x);
    }
  }
  return out;
}
/** Rough dry weight in kilos, for deciding when a drum is full. */
const KG: Partial<Record<Item['type'], number>> = {
  tee: 0.18,
  shirt: 0.25,
  polo: 0.22,
  roll: 0.3,
  knit: 0.45,
  cardigan: 0.5,
  hoodie: 0.6,
  overshirt: 0.6,
  jeans: 0.75,
  chinos: 0.5,
  trousers: 0.5,
  sweats: 0.5,
  dress: 0.4,
  jumpsuit: 0.5,
  shorts: 0.25,
  skirt: 0.3,
  sleepwear: 0.4,
  coat: 1.6,
  jacket: 0.9,
  shell: 0.5,
};
const bulk = (i: Item) => KG[i.type] ?? 0.2;

function washFor(s: State, t: WashTask): Due[] {
  const out: Due[] = [];
  const now = s.now;
  const id = `${t.link}|${t.title}|${t.at}`;
  // the cleaner needs days and the machine needs hours, so each gets its own deadline
  for (const cleaner of [true, false]) {
    const items = t.items.filter(i => dryClean(i) === cleaner);
    if (!items.length) {
      continue;
    }
    const by = Math.min(
      ...items.map(i => availability({ ...i, status: 'basket' }, t.at, now, s.settings).by ?? t.by),
    );
    if (by <= now) {
      continue;
    }
    // the evening before, or on the last wash day that is early enough. The cleaner does not wait for wash days
    const on = cleaner ? undefined : washOn(by, now, s.settings.washDays);
    const first = on ?? eveBefore(by, s.settings.notifyAt);
    const last = by - 2 * HOUR;
    const k = cleaner ? 'clean' : 'wash';
    const need = t.must
      ? `You need ${one(items)} for ${t.title} ${onDay(t.at, now)}.`
      : `The best pick for ${t.title} ${onDay(t.at, now)}.`;
    const loads = !cleaner && s.machine ? washes(items, s.machine, s.settings) : [];
    const how = loads.length === 1 && loads[0].set ? ` ${settingText(loads[0])}.` : '';
    const body = (items.length > 2 ? `${cap(list(items.map(called)))}. ${need}` : need) + how;
    const base = { kind: 'wash' as const, link: '#laundry', due: by, push: true };
    if (now >= last && t.must) {
      out.push({
        ...base,
        key: `${k}2:${id}`,
        title: cleaner
          ? `Take ${them(items)} to the cleaner by ${clock(by)}`
          : `Start the wash by ${clock(by)}`,
        body: cleaner
          ? body
          : `${cap(items.length > 2 ? list(items.map(called)) : them(items))}. ${need}${how}`,
      });
    } else if (now >= first) {
      out.push({
        ...base,
        key: `${k}1:${id}`,
        title: cleaner
          ? `Take ${them(items)} to the cleaner ${gap(by, now) > 0 && new Date(now).getHours() >= 17 ? 'tomorrow' : 'today'}`
          : `Wash ${them(items)} today`,
        body,
      });
    }
  }
  return out;
}
function morning(s: State): Due | null {
  const now = s.now;
  const p = upcoming(s, 1).find(x => dayKey(x.plan.at) === dayKey(now) && x.plan.at > now);
  const seen = new Map<Occasion, number>();
  // no plan: what this weekday usually asks for
  if (!p) {
    for (const l of s.log) {
      if (new Date(l.at).getDay() === new Date(now).getDay()) {
        seen.set(l.occ, (seen.get(l.occ) ?? 0) + 1);
      }
    }
  }
  const occ = p?.plan.occ ?? [...seen].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'casual';
  const ctx = ctxOf(s, occ);
  const pick = p ? p.pick : answer(s.items, ctx, { n: 1 }).ready[0];
  if (!pick) {
    return null;
  }
  const w = s.forecast ? ctxOf(s, occ, p?.plan.at) : null;
  return {
    key: `morning:${dayKey(now)}`,
    kind: 'plan',
    title: outfitName(pick.o),
    body: [
      w && `${Math.round(w.temp)}° and ${w.rain ? 'rain' : 'dry'}.`,
      p ? `${p.plan.title} at ${clock(p.plan.at)}.` : `For ${OCC[occ].label.toLowerCase()}.`,
    ]
      .filter(Boolean)
      .join(' '),
    link: '#today',
    due: new Date(now).setHours(12, 0, 0, 0),
    push: true,
  };
}

/* ---------- running it ---------- */
const OURS = /^(wash1|wash2|clean1|clean2|hang|basket|pack|morning):/;
/** Learn the usual wash day from the days washes were started. */
function usualDay(r: Dresser, s: State) {
  const h = r.store.kv<{ days: number[]; last: string }>('washdays') ?? { days: [], last: '' };
  const on = s.items
    .filter(i => i.status === 'washing' && i.washAt && !dryClean(i))
    .map(i => i.washAt!)
    .sort((a, b) => b - a)[0];
  if (on && dayKey(on) > h.last) {
    h.days = [...h.days, new Date(on).getDay()].slice(-10);
    h.last = dayKey(on);
    r.store.setKv('washdays', h);
  }
  const n = (d: number) => h.days.filter(x => x === d).length;
  const best = [0, 1, 2, 3, 4, 5, 6].sort((a, b) => n(b) - n(a))[0];
  return h.days.length >= 4 && n(best) >= h.days.length / 2 ? best : null;
}
/** `quietly`: only take back what is no longer true, used right after a change. */
export async function tick(r: Dresser, quietly = false) {
  const s = r.store.state('owner');
  const have = s.notices.filter(n => OURS.test(n.key));
  if (quietly && !have.length) {
    return;
  }
  const due = reminders(s, { usual: usualDay(r, s) });
  const keys = new Set(due.map(d => d.key));
  for (const n of have) {
    if (!keys.has(n.key)) {
      unnotify(r, n.key);
    }
  }
  if (quietly) {
    return;
  }
  for (const n of s.notices) {
    if (!keys.has(n.key) && ((n.due && n.due < s.now - 12 * HOUR) || n.at < s.now - 30 * DAY)) {
      unnotify(r, n.key); // anyone's old news
    }
  }
  if (!quiet(s.now)) {
    for (const { push, ...n } of due.sort((a, b) => (a.due ?? 0) - (b.due ?? 0))) {
      await notify(r, n, { push });
    }
  }
  await flush(r);
}
