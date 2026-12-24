// Trips and events in the conversation: making, changing and deleting them, for a model (tools) and by rules. Outfits always keep to shared/logic.ts, whoever chose them.
import { z } from 'zod';
import { spread } from '../../../shared/language/activities.ts';
import { daysOf, endOf } from '../../../shared/language/dates.ts';
import { meant } from '../../../shared/language/left-out.ts';
import type { Said } from '../../../shared/language/said.ts';
import {
  after,
  answer,
  asStyle,
  availFor,
  basicText,
  cap,
  ctxOf,
  DAY,
  eventIn,
  type Fix,
  mend,
  OCC,
  type Outfit,
  type Packing,
  pack,
  pieces,
  shortName,
  skyKey,
  slot,
  styleIn,
  sweatOn,
  TYPES,
  tripWashes,
  upcoming,
  upper,
  weatherAt,
} from '../../../shared/logic.ts';
import { read } from '../../../shared/talk.ts';
import type { Item, Occasion, Plan, Slot, State, Trip, TripHow } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { daily } from '../planning/trip-weather.ts';
import { adopt, type Place, places, type TripWeather, tripWeather } from '../planning/weather.ts';
import {
  at,
  clock,
  day,
  hour,
  iso,
  type Kit,
  list,
  long,
  make,
  nil,
  quote,
  short,
  state,
  style,
  type Turn,
  text,
  usable,
  wd,
} from './turn.ts';

const plusDays = (t: number, d: number) => {
  const x = new Date(t);
  x.setDate(x.getDate() + d);
  return x.getTime();
};
const noon = (t: number) => new Date(t).setHours(12, 0, 0, 0);
const between = (a: number, b: number) => Math.round((noon(b) - noon(a)) / DAY);
/** A town by its name. The first one the service gives is the best known; a country or region decides between two. */
async function town(
  name: string,
  near?: string | null,
): Promise<{ place: Place; exact: boolean } | null> {
  const [q, rest] = name.split(/\s*,\s*/);
  const l = await places(q);
  const hint = (near || rest || '').toLowerCase();
  const fits = (p: Place) =>
    !hint ||
    [p.country, p.region ?? '', p.code ?? ''].some(
      x => x.toLowerCase() === hint || (hint.length > 3 && x.toLowerCase().includes(hint)),
    );
  const p = l.find(fits) ?? l[0];
  return p ? { place: p, exact: p.name.toLowerCase() === q.toLowerCase() } : null;
}

/* ---------- making and changing a trip ---------- */
export interface Want {
  id?: string;
  place?: string;
  lat?: number;
  lon?: number;
  from?: number;
  days?: number;
  acts?: Occasion[];
  how?: Partial<Omit<TripHow, 'sky'>>;
  temp?: number;
  rain?: boolean /** outfits by day; null lets the rules choose that day again */;
  picks?: Record<number, string[] | null> /** choose every day again */;
  fresh?: boolean /** keep all outfits as they are answered now */;
  hold?: boolean;
}
export interface Made {
  trip: Trip;
  k: Packing;
  fixes: Fix[];
  s: State;
}
/** Saves a trip with its weather and an outfit for every day that keeps to the rules in shared/logic.ts, whatever was asked for. */
export async function saveTrip(r: Dresser, w: Want): Promise<Made> {
  const { store } = r;
  const was = w.id ? store.need('trip', w.id) : null;
  if (was?.state === 'done') {
    throw new Fail(409, 'done', 'That trip is over.');
  }
  const from = w.from ?? was?.from;
  const days = Math.max(1, Math.min(60, w.days ?? was?.days ?? 0));
  const name = (w.place ?? was?.place ?? '').slice(0, 80);
  if (!name || from === undefined || !(w.days ?? was?.days)) {
    throw new Fail(400, 'invalid', 'A trip needs a place and dates.');
  }
  const moved = w.place !== undefined && w.place !== was?.place;
  const lat = moved ? w.lat : was?.lat;
  const lon = moved ? w.lon : was?.lon;
  const same = !!was && !moved && was.from === from && was.days === days;
  const inside = <T>(o?: Record<number, T>) => {
    const e = Object.entries(o ?? {}).filter(([d]) => +d < days);
    return e.length ? (Object.fromEntries(e) as Record<number, T>) : undefined;
  };
  const h = was?.how ?? {};
  const how: TripHow = {
    what: inside(w.how?.what ?? h.what),
    sweat: inside(w.how?.sweat ?? h.sweat),
    wash: (w.how?.wash ?? h.wash)?.filter(d => d < days),
    bag: w.how && 'bag' in w.how ? w.how.bag : h.bag,
    not: w.how?.not ?? h.not,
    ...(same && h.sky && { sky: h.sky }),
  };
  for (const k of Object.keys(how) as (keyof TripHow)[]) {
    if (
      how[k] === undefined ||
      (Array.isArray(how[k]) && k === 'not' && !(how[k] as string[]).length)
    ) {
      delete how[k];
    }
  }
  const swaps: Record<number, string[]> = w.fresh ? {} : { ...inside(was?.swaps) };
  for (const [d, ids] of Object.entries(w.picks ?? {})) {
    if (+d < days) {
      if (ids?.length) {
        swaps[+d] = ids;
      } else {
        delete swaps[+d];
      }
    }
  }
  const typed = w.temp !== undefined || w.rain !== undefined;
  const not = how.not ?? [];
  const keep = (x: string) => {
    if (x.startsWith('basic:')) {
      return true;
    }
    const i = store.get('item', x);
    return !!i && !not.includes(i.id) && !not.includes(i.type);
  };
  // the weather first, because the outfits depend on it. Without it the trip is made all the same
  const [sky, all] =
    lat === undefined || lon === undefined
      ? [[], null]
      : await Promise.all([
          daily(lat, lon, from, days).catch(() => []),
          w.temp !== undefined || (same && was?.temp !== undefined)
            ? null
            : tripWeather(r, lat, lon, from, days).catch((): TripWeather | null => null),
        ]);
  if (sky.some(Boolean) && w.temp === undefined) {
    how.sky = { key: skyKey({ lat, lon, from, days }), at: Date.now(), days: sky };
  }
  const base: Trip = {
    ...(was ?? { id: id('t'), packed: [], state: 'planned' as const }),
    place: name,
    lat,
    lon,
    from,
    days,
    acts: Array.from({ length: days }, (_, d) => w.acts?.[d] ?? was?.acts[d] ?? asStyle(null)),
    packed: (was?.packed ?? []).filter(keep),
    how,
    swaps: Object.keys(swaps).length ? swaps : undefined,
    ...(typed
      ? {
          temp: w.temp ?? all?.temp ?? was?.temp,
          rain: w.rain ?? all?.rain ?? was?.rain ?? false,
          weather: was?.weather && { ...was.weather, set: { temp: true, rain: true } },
        }
      : all
        ? { temp: all.temp, rain: all.rain, weather: undefined }
        : !same && { temp: undefined, rain: undefined, weather: undefined }),
  };
  const s = store.state('owner');
  const m = mend({ ...s, trips: s.trips.filter(t => t.id !== base.id) }, base);
  const trip = Object.fromEntries(
    Object.entries({ ...base, swaps: w.hold || base.swaps ? m.swaps : undefined }).filter(
      ([, v]) => v !== undefined,
    ),
  ) as unknown as Trip;
  store.change(() => store.put('trip', trip));
  adopt(r);
  const now = store.state('owner');
  const t = now.trips.find(x => x.id === trip.id)!;
  return { trip: t, k: pack(now, t), fixes: m.fixes, s: now };
}
/** Pieces that are worn on more than one day, shoes, coats and accessories aside: nobody wonders about those. */
export const repeats = (k: Packing) =>
  k.list.filter(i => k.worn[i.id] > 1 && after(i) !== 'wardrobe');
const WHY: Record<Fix['why'], string> = {
  worn: 'needs a wash by then',
  wet: 'would still be drying',
  away: 'is not at home or not clean in time',
  left: 'was to stay at home',
  bare: 'was missing',
};
/** A trip as the model hears about it: only what is so, and what the rules changed. */
function tell({ trip: t, k, fixes, s }: Made) {
  const day = (d: number) => `day ${d + 1}`;
  const w = t.weather;
  return {
    id: t.id,
    place: t.place,
    from: iso(t.from),
    to: iso(plusDays(t.from, t.days - 1)),
    days: k.days.map(d => {
      const x = t.how?.sky?.key === skyKey(t) ? t.how.sky.days[d.d] : null;
      return {
        day: d.d + 1,
        date: short(d.at),
        what: t.how?.what?.[d.d] ?? OCC[d.occ].label,
        ...(x && { weather: `${x.min} to ${x.max} °C${x.rain ? ', rain' : ''}` }),
        ...(sweatOn(t, d.d) && { sweat: sweatOn(t, d.d) > 1 ? 'a lot' : 'some' }),
        pieces: d.outfit ? pieces(d.outfit.o).map(i => i.name) : 'nothing suitable in the wardrobe',
      };
    }),
    ...(w
      ? {
          weather_usually_or_forecast: `${w.kind === 'usual' ? 'usually' : 'forecast'} ${w.min} to ${w.max} °C${w.rain ? ', rain' : ''}`,
        }
      : t.temp === undefined && { weather: 'unknown' }),
    changed_by_the_rules: fixes.map(f =>
      f.why === 'bare'
        ? `${day(f.d)}: ${f.to!.name} was added`
        : `${day(f.d)}: ${f.item!.name} ${WHY[f.why]}, ${f.to ? `${f.to.name} instead` : 'left out'}`,
    ),
    worn_more_than_once: repeats(k).map(
      i =>
        `${i.name}: ${list(k.days.filter(d => d.outfit?.ids.includes(i.id)).map(d => day(d.d)))}`,
    ),
    worn_although_not_fresh: k.stale.map(
      x => `${x.item.name} on ${day(x.d)}, nothing else is left`,
    ),
    wash_on_the_way: tripWashes(t).map(day),
    wash_before_leaving: k.wash.map(x => `${x.i.name} by ${short(x.by)}`),
    hand_luggage: t.how?.bag === 'hand',
    also_packed: k.basics.map(basicText),
    ...(t.packed.length && {
      already_in_the_suitcase: t.packed.filter(x => !x.startsWith('basic:')).length,
    }),
    ...(s.items.length < 5 && { note: 'There are hardly any clothes in the wardrobe yet.' }),
  };
}

/* ---------- making and changing an event ---------- */
interface WantPlan {
  id?: string;
  title?: string;
  occ?: Occasion;
  at?: number;
  place?: string;
  ids?: string[];
  not?: string[];
  another?: boolean;
}
export interface MadePlan {
  plan: Plan;
  items: Item[];
  need: { i: Item; by: number }[];
  fixes: string[];
  none: boolean;
}
export function savePlan(r: Dresser, w: WantPlan): MadePlan {
  const { store } = r;
  const was = w.id ? store.need('plan', w.id) : null;
  const plan: Plan = {
    ...(was ?? { id: id('p'), source: 'you' as const, title: '', occ: asStyle(null), at: 0 }),
    ...(w.title && { title: w.title.slice(0, 80) }),
    ...(w.occ && { occ: w.occ }),
    ...(w.at && { at: w.at }),
    ...(w.place && { place: w.place.slice(0, 80) }),
  };
  const fixes: string[] = [];
  if (!plan.title || !plan.at) {
    throw new Fail(400, 'invalid', 'An event needs a name and a time.');
  }
  if ((w.occ && was && w.occ !== was.occ) || w.another) {
    delete plan.ids;
    plan.skip = w.another ? ((was?.skip ?? 0) + 1) % 50 : undefined;
  }
  if (w.ids?.length || w.not?.length) {
    const s = store.state('owner');
    const can = availFor(s, plan.at, plan.id);
    const ctx = ctxOf(s, plan.occ, Math.max(plan.at, s.now), plan);
    const out = (i: Item) => !!w.not?.includes(i.id) || !!w.not?.includes(i.type);
    const first: Outfit = {};
    const given =
      w.ids ?? plan.ids ?? upcoming(s, 60).find(p => p.plan.id === plan.id)?.pick?.ids ?? [];
    for (const x of given) {
      const i = s.items.find(y => y.id === x);
      if (i) {
        first[slot(i)] = i;
      }
    }
    const lock: Partial<Record<Slot, Item | null>> = {};
    const bad: Item[] = [];
    for (const i of pieces(first)) {
      if (out(i) || can(i).k === 'no') {
        bad.push(i);
      } else {
        lock[slot(i)] = i;
      }
    }
    for (const k of ['mid', 'outer', 'extra'] as Slot[]) {
      if (upper(first) && !first[k]) {
        lock[k] = null;
      }
    }
    if (first.full && lock.full) {
      lock.top = null;
      lock.bottom = null;
    } else if (first.top || first.bottom) {
      lock.full = null;
    }
    const a = answer(
      s.items.filter(i => !out(i)),
      ctx,
      { lock, n: 1, avail: can },
    );
    const x = a.ready[0] ?? a.wash?.outfit;
    if (x) {
      plan.ids = x.ids;
      for (const i of bad) {
        if (w.ids) {
          fixes.push(
            `${i.name} ${out(i) ? 'was to stay at home' : 'is not at home or not clean in time'}${x.o[slot(i)] ? `, ${x.o[slot(i)]!.name} instead` : ''}`,
          );
        }
      }
      for (const i of pieces(x.o)) {
        if (w.ids && !w.ids.includes(i.id) && !bad.some(b => slot(b) === slot(i))) {
          fixes.push(`${i.name} was added`);
        }
      }
    } else if (w.ids) {
      fixes.push('That outfit is not possible, the app chose another one');
    }
  }
  store.change(() =>
    store.put(
      'plan',
      Object.fromEntries(
        Object.entries(plan).filter(([, v]) => v !== undefined),
      ) as unknown as Plan,
    ),
  );
  const s = store.state('owner');
  const p = upcoming(s, Math.max(14, Math.ceil((plan.at - s.now) / DAY) + 1)).find(
    x => x.plan.id === plan.id,
  );
  const items = p?.pick ? pieces(p.pick.o) : [];
  const can = availFor(s, plan.at, plan.id);
  return {
    plan: s.plans.find(x => x.id === plan.id) ?? plan,
    items,
    need: items.flatMap(i => {
      const a = can(i);
      return a.k === 'wash' ? [{ i, by: a.by! }] : [];
    }),
    fixes,
    none: !items.length,
  };
}
/** Takes something away, with a way back. An event out of a calendar is only hidden. */
export function drop(t: Turn, x: string): { title: string } {
  const { store } = t.r;
  const trip = store.get('trip', x);
  const plan = trip ? undefined : store.need('plan', x);
  const c = store.change(() => {
    if (plan) {
      return void (plan.source === 'calendar'
        ? store.put('plan', { ...plan, hidden: true })
        : store.del('plan', plan.id));
    }
    if (trip!.state === 'away') {
      for (const y of trip!.packed) {
        const i = store.get('item', y);
        if (i?.status === 'packed') {
          store.put('item', { ...i, status: 'ready', updated: Date.now() });
        }
      }
    }
    store.del('trip', x);
  }, 'Deleted');
  const title = trip?.place ?? plan!.title;
  t.done({ id: x, title, text: 'Deleted', undo: c.undo });
  return { title };
}

/* ---------- tools ---------- */
const Days = z
  .array(
    z.object({
      day: z.number().int().min(1).max(60).describe('1 is the first day'),
      what: nil(text(40)).describe('What happens, in one or two words of the person: "Hiking"'),
      style: nil(style),
      sweat: nil(z.enum(['none', 'some', 'a lot'])),
      pieces: nil(z.array(text(60)).max(12)).describe(
        'Ids from the wardrobe: top and bottom (or a dress), shoes, and layers for the weather. Leave out to let the app choose',
      ),
    }),
  )
  .max(60);
export const planKit: Kit = t => {
  const { r } = t;
  const { store } = r;
  /** A place by the id from find_place, or by its name. */
  const spot = async (name: string, country?: string | null): Promise<Place> => {
    const had = t.found.get(name);
    if (had) {
      return had;
    }
    t.step(`Looking up ${name.slice(0, 40)}`);
    const x = await town(name, country);
    if (!x) {
      throw new Fail(404, 'not_found', `No town called ${name.slice(0, 40)} was found.`);
    }
    return x.place;
  };
  return {
    find_place: make(
      t,
      'Find towns by name. Only needed when a name could mean several places.',
      z.object({ name: text(80) }),
      async ({ name }) => {
        t.step(`Looking up ${name.slice(0, 40)}`);
        return {
          places: (await places(name)).slice(0, 6).map(p => {
            const k = 'place' + (t.found.size + 1);
            t.found.set(k, p);
            return { id: k, name: p.name, region: p.region, country: p.country };
          }),
        };
      },
    ),
    weather: make(
      t,
      'The weather at a place on given dates: day by day where the forecast reaches, else what is usual there at that time of the year.',
      z.object({
        place: text(80).describe('Name of a town, or an id from find_place'),
        country: nil(text(60)),
        from: day,
        days: z.number().int().min(1).max(60),
      }),
      async i => {
        const now = Date.now();
        const from = usable(at(i.from), now, 'from');
        const p = await spot(i.place, i.country);
        t.step(`Checking the weather in ${p.name}`);
        const [sky, all] = await Promise.all([
          daily(p.lat, p.lon, from, i.days).catch(() => []),
          tripWeather(r, p.lat, p.lon, from, i.days),
        ]);
        return {
          place: p.name,
          country: p.country,
          kind: all.kind === 'usual' ? 'usual for these dates, not a forecast' : 'forecast',
          unit: '°C',
          all: { min: all.min, max: all.max, feels_like_by_day: all.temp, rain: all.rain },
          ...(sky.some(Boolean) && {
            days: sky.flatMap((x, d) =>
              x
                ? [
                    {
                      day: d + 1,
                      date: short(plusDays(from, d)),
                      min: x.min,
                      max: x.max,
                      rain: x.rain,
                      chance_of_rain: x.chance,
                      wind: x.wind,
                    },
                  ]
                : [],
            ),
          }),
        };
      },
    ),
    plans: make(
      t,
      'What is coming up: events, those of the calendar included, and trips with their days.',
      z.object({}),
      () => {
        t.step('Checking the calendar');
        const s = state(t);
        const up = upcoming(s, 60);
        return {
          now: `${long(s.now)}, ${clock(s.now)}`,
          events: up.slice(0, 40).map(p => ({
            id: p.plan.id,
            title: p.plan.title.slice(0, 80),
            when: `${short(p.plan.at)} ${clock(p.plan.at)}`,
            date: iso(p.plan.at),
            style: OCC[p.plan.occ].label,
            ...(p.plan.place && { place: p.plan.place.slice(0, 80) }),
            ...(p.plan.source === 'calendar' && { from_calendar: true }),
            outfit: p.pick ? pieces(p.pick.o).map(i => i.name) : 'none',
          })),
          trips: s.trips
            .filter(x => x.state !== 'done' && x.from + x.days * DAY > s.now)
            .slice(0, 10)
            .map(x => ({ state: x.state, ...tell({ trip: x, k: pack(s, x), fixes: [], s }) })),
          in_the_calendar_without_a_trip: s.notices
            .filter(n => n.key.startsWith('trip-suggest:'))
            .slice(0, 5)
            .map(n => ({
              text: (n.body ?? '').split('. ')[0].slice(0, 120),
              date: n.due && iso(n.due),
            })),
        };
      },
    ),
    save_trip: make(
      t,
      'Make a trip, or change one when id is given: then only what is given changes. The app adds the weather, checks every outfit against the rules (what needs a wash, what is clean and at home) and answers with the trip as it is now. For a new trip give place, from and to, and what happens on each day.',
      z.object({
        id: nil(text(60)).describe('Only for a trip that exists'),
        place: nil(text(80)).describe('Name of a town, or an id from find_place'),
        country: nil(text(60)),
        from: nil(day),
        to: nil(day).describe('Last day'),
        leave: nil(hour).describe('When they leave on the first day, only if they said so'),
        days: nil(Days).describe('Only the days there is something to say about'),
        wash_days: nil(z.array(z.number().int().min(1).max(60)).max(30)).describe(
          'Days on whose evening they can wash clothes there. Empty when they cannot',
        ),
        hand_luggage: nil(z.boolean()),
        leave_at_home: nil(z.array(text(60)).max(40)).describe(
          'What must not be packed: ids of pieces, or kinds: ' + Object.keys(TYPES).join(', '),
        ),
        temperature: nil(z.number().min(-40).max(50)).describe(
          'Only when the person says what the weather will be',
        ),
        rain: nil(z.boolean()).describe('Only when the person says so'),
      }),
      async i => {
        const s = state(t);
        const now = s.now;
        const was = i.id ? store.need('trip', i.id) : null;
        const p =
          i.place && (!was || i.place !== was.place) ? await spot(i.place, i.country) : null;
        t.step(`Packing for ${p?.name ?? was?.place ?? 'the trip'}`);
        const from = i.from
          ? usable(at(i.from, i.leave ?? (was ? clock(was.from) : '08:00')), now, 'from')
          : was && i.leave
            ? at(iso(was.from), i.leave)
            : was?.from;
        const to = i.to ? usable(at(i.to), now, 'to') : undefined;
        if (from !== undefined && to !== undefined && between(from, to) < 0) {
          throw new Fail(400, 'invalid', 'The trip ends before it starts.');
        }
        if (!was && (from === undefined || to === undefined || !p)) {
          throw new Fail(400, 'invalid', 'A new trip needs place, from and to.');
        }
        const days = from !== undefined && to !== undefined ? between(from, to) + 1 : was!.days;
        const acts = [...(was?.acts ?? [])];
        const what = { ...was?.how?.what };
        const sweat = { ...was?.how?.sweat };
        const picks: NonNullable<Want['picks']> = {};
        const wrong: string[] = [];
        for (const d of i.days ?? []) {
          const n = d.day - 1;
          if (n >= days) {
            wrong.push(`There is no day ${d.day}`);
            continue;
          }
          for (let j = acts.length; j < n; j++) {
            acts[j] = asStyle(null);
          }
          if (d.style) {
            if (acts[n] !== d.style) {
              picks[n] = null;
            }
            acts[n] = d.style;
          }
          acts[n] ??= asStyle(null);
          if (d.what) {
            what[n] = d.what.slice(0, 40);
          }
          if (d.sweat) {
            sweat[n] = d.sweat === 'a lot' ? 2 : d.sweat === 'some' ? 1 : 0;
          }
          if (d.pieces?.length) {
            const ok = d.pieces.filter(x => store.get('item', x));
            wrong.push(
              ...d.pieces
                .filter(x => !ok.includes(x))
                .map(x => `${x.slice(0, 60)} is not in the wardrobe`),
            );
            if (ok.length) {
              picks[n] = ok;
            }
          }
        }
        const not = i.leave_at_home?.flatMap(x =>
          x in TYPES || store.get('item', x)
            ? [x]
            : (wrong.push(`${x.slice(0, 60)} is neither a kind nor in the wardrobe`), []),
        );
        const made = await saveTrip(r, {
          id: was?.id,
          ...(p && { place: p.name, lat: p.lat, lon: p.lon }),
          from,
          days,
          acts,
          how: {
            what,
            sweat,
            ...(i.wash_days && { wash: i.wash_days.map(d => d - 1) }),
            ...(i.hand_luggage != null && { bag: i.hand_luggage ? 'hand' : undefined }),
            ...(not && { not }),
          },
          picks,
          hold: true,
          ...(i.temperature != null && { temp: i.temperature }),
          ...(i.rain != null && { rain: i.rain }),
          fresh: !!i.hand_luggage && !!was && was.how?.bag !== 'hand' && !was.packed.length,
        });
        t.card({ kind: 'trip', id: made.trip.id });
        return { ...tell(made), ...(wrong.length && { not_done: wrong }) };
      },
    ),
    save_event: make(
      t,
      'Make an event such as a dinner or a meeting, or change one when id is given. The app answers with the outfit for it.',
      z.object({
        id: nil(text(60)).describe('Only for an event that exists'),
        title: nil(text(80)).describe('Short, without the date: "Dinner with Anna"'),
        date: nil(day),
        time: nil(hour),
        style: nil(style),
        place: nil(text(80)),
        pieces: nil(z.array(text(60)).max(12)).describe(
          'Ids from the wardrobe. Leave out to let the app choose',
        ),
        leave_at_home: nil(z.array(text(60)).max(40)).describe('Kinds or ids it must not contain'),
        another_outfit: nil(z.boolean()),
      }),
      i => {
        t.step('Choosing an outfit');
        const was = i.id ? store.need('plan', i.id) : null;
        const usual = {
          work: '09:00',
          sport: '10:00',
          day: '11:00',
          formal: '12:00',
          date: '19:30',
          evening: '19:30',
        };
        if (!was && (!i.title || !i.date)) {
          throw new Fail(400, 'invalid', 'A new event needs title and date.');
        }
        const when =
          i.date || i.time
            ? usable(
                at(
                  i.date ?? iso(was!.at),
                  i.time ?? (was ? clock(was.at) : usual[eventIn(i.title ?? '') ?? 'day']),
                ),
                Date.now(),
                'date',
              )
            : undefined;
        const wrong = (i.pieces ?? []).filter(x => !store.get('item', x));
        const ids = i.pieces?.filter(x => !wrong.includes(x));
        const m = savePlan(r, {
          id: was?.id,
          title: i.title ?? undefined,
          occ: i.style ?? styleIn(i.title ?? '') ?? undefined,
          at: when,
          place: i.place ?? undefined,
          ids,
          not: i.leave_at_home ?? undefined,
          another: i.another_outfit ?? undefined,
        });
        t.card({ kind: 'plan', id: m.plan.id });
        const w = weatherAt(state(t), Math.max(m.plan.at, Date.now()), m.plan);
        return {
          id: m.plan.id,
          title: m.plan.title,
          when: `${short(m.plan.at)} ${clock(m.plan.at)}`,
          style: OCC[m.plan.occ].label,
          outfit: m.none ? 'nothing suitable in the wardrobe' : m.items.map(x => x.name),
          ...(w.known && { weather: `${Math.round(w.temp)} °C${w.rain ? ', rain' : ''}` }),
          changed_by_the_rules: [
            ...m.fixes,
            ...wrong.map(x => `${x.slice(0, 60)} is not in the wardrobe`),
          ],
          wash_before: m.need.map(x => `${x.i.name} by ${short(x.by)}`),
        };
      },
    ),
    delete_trip_or_event: make(
      t,
      'Delete one trip or event, only when the person asks for it in their last message. They can undo it.',
      z.object({ id: text(60) }),
      ({ id: x }) => {
        if (t.deleted) {
          throw new Fail(
            409,
            'one',
            'Only one thing can be deleted at a time. Ask the person to say so again for the next one.',
          );
        }
        const g = drop(t, x);
        t.deleted++;
        return { deleted: g.title, can_be_undone: true };
      },
    ),
  };
};

/* ---------- without a model ---------- */
/** What was asked for and could not be done yet, kept until the next message. */
export interface Pending {
  text: string;
  ask: 'when' | 'where' | 'until';
}
const ASK = { when: 'When?', where: 'Where?', until: 'Until when?' };
/** The facts nobody sees at once: what is not fresh, what has to be washed first, what is missing. */
export function remarks(k: Packing, now = Date.now()): string[] {
  const out: string[] = [];
  const soon = [...new Set(k.stale.map(x => x.item))];
  const bare = k.days.filter(d => !d.outfit);
  if (soon.length) {
    out.push(
      `${cap(list(soon.map(shortName)))} ${soon.length > 1 || /s$/.test(shortName(soon[0])) ? 'are' : 'is'} worn again unwashed, nothing else is left.`,
    );
  }
  if (k.wash.length) {
    out.push(
      `To wash first: ${list(k.wash.slice(0, 4).map(x => shortName(x.i)))}, by ${short(k.by!)}.`,
    );
  }
  if (bare.length) {
    out.push(
      bare.length === k.days.length
        ? 'Nothing suitable in the wardrobe.'
        : `Nothing suitable for ${list(bare.map(d => wd(d.at)))}.`,
    );
  }
  void now;
  return out;
}
const whats = (t: Trip) => {
  const by = new Map<string, number[]>();
  for (const [d, x] of Object.entries(t.how?.what ?? {})) {
    by.set(x, [...(by.get(x) ?? []), +d]);
  }
  return list(
    [...by].map(
      ([x, ds], j) =>
        `${j ? x.toLowerCase() : x} ${ds.length === t.days && t.days > 1 ? 'every day' : list(ds.map(d => wd(plusDays(t.from, d))))}`,
    ),
  );
};
/** One turn by rules alone. It says what it did and what it did not understand, and asks for what is missing. */
export async function planRules(
  t: Turn,
  message: string,
  pending?: Pending,
): Promise<{ text: string; pending?: Pending }> {
  const { r } = t;
  const now = Date.now();
  const s = state(t);
  const alone = read(message, now);
  const joined =
    pending &&
    {
      when: `${pending.text}, ${message}`,
      where: `${pending.text}, trip to ${message}`,
      until: `${pending.text}, ${alone.days || /\buntil|till\b/i.test(message) ? '' : 'until '}${message}`,
    }[pending.ask];
  const helps =
    pending &&
    {
      when: alone.from !== undefined || alone.at !== null,
      where: true,
      until: !!alone.days || !!alone.from || !!alone.until,
    }[pending.ask];
  const whole = helps ? joined! : message;
  const x = helps ? read(whole, now) : alone;
  const trip = s.trips.find(y => y.id === t.about && y.state !== 'done');
  const plan = s.plans.find(y => y.id === t.about);
  const more = (said: string[]) => said.filter(Boolean).join(' ');
  const facts =
    x.not.length ||
    x.sweat.length ||
    x.wash ||
    x.bag ||
    x.doing.length ||
    x.longer ||
    x.until ||
    x.another ||
    x.drop ||
    x.temp !== undefined ||
    x.rain !== undefined;
  // a new trip: it says where to, or it sounds like one and nothing is being talked about
  const away =
    x.trip &&
    (!!x.place ||
      !trip ||
      /\b(?:a|an|another|new)\s+(?:\w+\s+)?(?:trip|holiday|vacation|weekend)\b/i.test(message)) &&
    !(x.clock && x.occ && !x.place) &&
    !(trip && x.place?.toLowerCase() === trip.place.toLowerCase());
  /** A date that has nothing to do with the trip being talked about. */
  const elsewhere =
    !!trip &&
    x.doing.length > 0 &&
    x.doing.every(d => d.on?.every(o => !('n' in o)) && !daysOf(d.on, trip).length);
  const starts = x.from !== undefined && /\b(from|start(s|ing)?|leav(e|ing))\b/i.test(message);
  if (
    !x.occ &&
    !helps &&
    !away &&
    !facts &&
    (/\?\s*$/.test(message) ||
      /^(what|which|how|when|where|why|who|do|does|is|are|can)\b/i.test(message.trim()))
  ) {
    return { text: 'Not understood. Try “Dinner on Friday at 20:00” or “Lisbon, 3 to 7 January”.' };
  }
  if (!helps && !away && (trip || plan) && x.drop) {
    const g = drop(t, t.about!);
    return { text: `${g.title} is deleted.` };
  }
  if (x.drop) {
    return { text: 'Which one? Open it in the list to delete it.' };
  }
  if (!away && trip && !(x.clock && x.occ) && !elsewhere && (facts || starts)) {
    return changeTrip(t, trip, x);
  }
  if (
    !away &&
    plan &&
    !(
      x.occ &&
      x.at &&
      x.title &&
      !x.another &&
      x.title.toLowerCase() !== plan.title.toLowerCase()
    ) &&
    (x.not.length || x.another || x.at || x.occ)
  ) {
    return changePlan(t, plan, x, message);
  }
  if (away || (!x.occ && x.place && !x.clock && !facts)) {
    let where: { name: string; lat?: number; lon?: number } | null = null;
    let down = false;
    if (x.place) {
      t.step(`Looking up ${x.place.slice(0, 40)}`);
      try {
        const p = await town(x.place);
        if (p?.exact) {
          where = { name: p.place.name, lat: p.place.lat, lon: p.place.lon };
        }
      } catch {
        down = true;
        if (away) {
          where = { name: cap(x.place) };
        }
      }
    }
    if (where || away) {
      const lost = x.place && !where ? [x.place] : [];
      if (!where) {
        return {
          text: more([quote([...lost, ...x.rest]), ASK.where]),
          pending: { text: lost.length ? whole.replace(lost[0], ' ') : whole, ask: 'where' },
        };
      }
      if (x.from === undefined) {
        return { text: more([quote(x.rest), ASK.when]), pending: { text: whole, ask: 'when' } };
      }
      if (!x.days) {
        return { text: more([quote(x.rest), ASK.until]), pending: { text: whole, ask: 'until' } };
      }
      const dates = { from: x.from, days: x.days };
      const { acts, what, lost: none } = spread(x.doing, dates);
      const f = asked(x, dates, s.items);
      t.step(`${down ? 'Packing' : 'Checking the weather'} ${down ? 'for' : 'in'} ${where.name}`);
      const m = await saveTrip(r, {
        place: where.name,
        lat: where.lat,
        lon: where.lon,
        ...dates,
        acts,
        how: { ...f.how, what },
        temp: x.temp,
        rain: x.rain,
      });
      t.card({ kind: 'trip', id: m.trip.id });
      return {
        text: more([
          whats(m.trip) ? `${whats(m.trip)}.` : 'Packed.',
          m.trip.temp === undefined ? 'No weather for it yet.' : '',
          ...remarks(m.k),
          quote([...x.rest, ...f.lost, ...none.map(d => d.what)]),
        ]),
      };
    }
  }
  // about a trip or an event, but nothing in it that these rules know
  if (!helps && (trip || plan) && !facts && !x.occ && x.at === null && x.from === undefined) {
    return { text: quote([message]) };
  }
  if (x.at === null) {
    if (facts && !x.occ) {
      return { text: 'For which trip or event? Open it in the list first.' };
    }
    return { text: ASK.when, pending: { text: whole, ask: 'when' } };
  }
  t.step('Choosing an outfit');
  const m = savePlan(r, { title: x.title, occ: x.occ ?? asStyle(null), at: x.at });
  t.card({ kind: 'plan', id: m.plan.id });
  return { text: planned(m, 'Planned.') };
}
const planned = (m: MadePlan, done: string) =>
  [
    m.none ? 'Nothing suitable in the wardrobe.' : done,
    m.need.length
      ? `To wash first: ${list(m.need.map(x => shortName(x.i)))}, by ${short(Math.min(...m.need.map(x => x.by)))}.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');
/** The parts of a sentence that say how a trip is, in the terms of the trip. */
function asked(x: Said, dates: Pick<Trip, 'from' | 'days'>, items: Item[], was: TripHow = {}) {
  const lost: string[] = [];
  const how: Partial<Omit<TripHow, 'sky'>> = {};
  const sweat = { ...was.sweat };
  const every = Array.from({ length: dates.days }, (_, d) => d);
  for (const w of x.sweat) {
    const on = w.on ? daysOf(w.on, dates) : every;
    if (!on.length) {
      lost.push('that day');
    }
    for (const d of on) {
      sweat[d] = w.much;
    }
  }
  if (x.sweat.length) {
    how.sweat = sweat;
  }
  if (x.wash === 'never') {
    how.wash = [];
  } else if (x.wash === 'once') {
    if (dates.days > 2) {
      how.wash = [Math.floor((dates.days - 1) / 2)];
    }
  } else if (x.wash) {
    const on = daysOf(x.wash, dates).filter(d => d < dates.days - 1);
    if (on.length) {
      how.wash = [...new Set([...(was.wash ?? []), ...on])].sort((a, b) => a - b);
    } else {
      lost.push('washing that day');
    }
  }
  if (x.bag) {
    how.bag = x.bag === 'hand' ? 'hand' : undefined;
  }
  const not = x.not.flatMap(w => {
    const m = meant(w, items);
    if (!m.length) {
      lost.push(w);
    }
    return m;
  });
  if (not.length) {
    how.not = [...new Set([...(was.not ?? []), ...not])];
  }
  return { how, lost };
}
async function changeTrip(t: Turn, trip: Trip, x: Said): Promise<{ text: string }> {
  const s = state(t);
  const from = x.from ?? trip.from;
  const days = Math.max(
    1,
    x.days ??
      (x.until ? endOf(x.until, from) : undefined) ??
      trip.days + (x.longer ?? 0) - (x.from ? between(trip.from, from) : 0),
  );
  const dates = {
    from: x.from
      ? new Date(from).setHours(
          new Date(trip.from).getHours(),
          new Date(trip.from).getMinutes(),
          0,
          0,
        )
      : from,
    days,
  };
  const f = asked(x, dates, s.items, trip.how);
  const sp = spread(x.doing, dates, { acts: trip.acts, what: trip.how?.what });
  const picks: NonNullable<Want['picks']> = {};
  sp.acts.forEach((o, d) => {
    if (o !== (trip.acts[d] ?? asStyle(null))) {
      picks[d] = null;
    }
  });
  t.step(`Packing for ${trip.place}`);
  const m = await saveTrip(t.r, {
    id: trip.id,
    ...dates,
    acts: sp.acts,
    how: { ...f.how, what: sp.what },
    temp: x.temp,
    rain: x.rain,
    picks,
    fresh: !trip.packed.length && (!!x.another || f.how.bag === 'hand'),
  });
  t.card({ kind: 'trip', id: trip.id });
  const done = [
    x.doing.length && whats(m.trip),
    x.not.length > f.lost.length && `Without ${list(x.not.filter(w => !f.lost.includes(w)))}`,
    x.wash &&
      x.wash !== 'never' &&
      m.trip.how?.wash?.length &&
      `Washing on ${list(m.trip.how.wash.map(d => wd(plusDays(m.trip.from, d))))}`,
    x.sweat.length && 'Fresh clothes after sweaty days',
    m.trip.how?.bag === 'hand' && x.bag && 'Hand luggage',
  ].filter(Boolean) as string[];
  const extra = [...x.rest, ...(x.place ? [x.place] : []), ...f.lost, ...sp.lost.map(d => d.what)];
  return {
    text: [
      done.length ? done.join('. ') + '.' : 'Changed.',
      ...(x.another && trip.packed.length
        ? ['The suitcase is already being packed, so the outfits stay.']
        : []),
      ...remarks(m.k),
      quote(extra),
    ]
      .filter(Boolean)
      .join(' '),
  };
}
function changePlan(t: Turn, plan: Plan, x: Said, message: string): { text: string } {
  const lost: string[] = [];
  const not = x.not.flatMap(w => {
    const m = meant(w, state(t).items);
    if (!m.length) {
      lost.push(w);
    }
    return m;
  });
  let when = x.at ?? undefined;
  // only a new hour, or only a new day: the other half stays
  if (when !== undefined) {
    const h = new Date(plan.at);
    const n = new Date(when);
    const day =
      /\b(today|tonight|tomorrow|mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d+(st|nd|rd|th)|in \d+ days?)/i.test(
        message,
      );
    if (!day) {
      when = h.setHours(
        n.getHours() +
          (n.getHours() < 12 && h.getHours() >= 17 && !/\bam\b|\d:\d/i.test(message)
            ? 12
            : 0) /* "at 9" about a dinner */,
        n.getMinutes(),
        0,
        0,
      );
    } else if (!x.clock) {
      when = n.setHours(h.getHours(), h.getMinutes(), 0, 0);
    }
  }
  t.step('Choosing an outfit');
  const m = savePlan(t.r, {
    id: plan.id,
    at: when,
    occ: x.occ && x.doing.length ? x.occ : undefined,
    not: not.length ? not : undefined,
    another: x.another,
  });
  t.card({ kind: 'plan', id: plan.id });
  return { text: [planned(m, 'Changed.'), quote(lost)].filter(Boolean).join(' ') };
}
