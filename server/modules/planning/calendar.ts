// Private iCal addresses become plans. The address is as good as a password, so it never reaches a log or an error message.
import { createHash } from 'node:crypto';
import ical, { type VEvent } from 'node-ical';
import { z } from 'zod';
import { DAY, eventIn, OCC, OCCASIONS, styleIn } from '../../../shared/logic.ts';
import type { Occasion, Plan } from '../../../shared/types.ts';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { apart } from '../../core/isolate.ts';
import { safeFetch } from '../../core/safe-fetch.ts';
import { Fail, id } from '../../core/store.ts';
import { notify, unnotify } from '../notifications/notifications.ts';
import { connected, type GoogleEvent, googleEvents } from '../session/google.ts';

const AHEAD = 21 * DAY;
const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (t: number | Date) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export interface Event {
  uid: string;
  title: string;
  at: number;
  end: number;
  allDay: boolean;
  where?: string;
}
const words = (v: unknown): string =>
  String(typeof v === 'object' && v && 'val' in v ? (v as { val: unknown }).val : (v ?? ''))
    .replace(/\s+/g, ' ')
    .trim();

/** Nobody dresses for something that happens every minute, and one invitation with such a rule makes tens of thousands of events. */
const TOO_OFTEN = /FREQ=(?:SECONDLY|MINUTELY)|BY(?:SECOND|MINUTE)=[^;\s]*,/i;
/** Every single occurrence between two moments: repeats, exceptions, moved and cancelled ones, all in this server's time zone. */
export function readCalendar(ics: string, from: number, to: number): Event[] {
  const out: Event[] = [];
  const seen = new Map<string, number>();
  for (const e of Object.values(ical.sync.parseICS(ics))) {
    if (e?.type !== 'VEVENT') {
      continue;
    }
    const v = e as VEvent;
    if (!v.start || v.status === 'CANCELLED' || TOO_OFTEN.test(String(v.rrule ?? ''))) {
      continue;
    }
    let all: ReturnType<typeof ical.expandRecurringEvent>;
    try {
      all = ical.expandRecurringEvent(v, {
        from: new Date(from),
        to: new Date(to),
        expandOngoing: true,
      });
    } catch {
      continue;
    } // one broken rule does not cost the rest
    for (const i of all) {
      const title = words(i.summary);
      const x = i.event;
      if (x.status === 'CANCELLED' || !title || !Number.isFinite(+i.start)) {
        continue;
      }
      // an occurrence is known by the day it was meant for, so a moved one keeps what the person changed
      const k =
        (v.uid || createHash('sha256').update(title).digest('hex').slice(0, 16)) +
        (i.isRecurring
          ? '|' + dayKey(i.isOverride && x.recurrenceid ? x.recurrenceid : i.start)
          : '');
      const n = (seen.get(k) ?? 0) + 1;
      seen.set(k, n);
      const where = words(x.location)
        .split(/[,;\n]/)[0]
        .trim();
      out.push({
        uid: n > 1 ? `${k}#${n}` : k,
        title: title.slice(0, 200),
        at: +i.start,
        end: Math.max(+i.end || 0, +i.start),
        allDay: i.isFullDay,
        ...(where &&
          !/^https?:|zoom|teams|meet\.google|webex/i.test(where) && { where: where.slice(0, 80) }),
      });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

const DULL = ['workingLocation', 'focusTime', 'outOfOffice', 'birthday'];
const noon = (d: string) => new Date(d + 'T00:00').getTime();
/** The same from Google's own calendar, without what was cancelled or declined. */
export function readGoogle(all: GoogleEvent[]): Event[] {
  return all
    .flatMap((e): Event[] => {
      const title = words(e.summary);
      const day = !!e.start?.date;
      const at = day ? noon(e.start!.date!) : Date.parse(e.start?.dateTime ?? '');
      const end = day ? noon(e.end?.date ?? e.start!.date!) : Date.parse(e.end?.dateTime ?? '');
      if (
        e.status === 'cancelled' ||
        !title ||
        !Number.isFinite(at) ||
        DULL.includes(e.eventType ?? '') ||
        e.attendees?.some(a => a.self && a.responseStatus === 'declined')
      ) {
        return [];
      }
      const where = words(e.location)
        .split(/[,;\n]/)[0]
        .trim();
      const first = e.originalStartTime?.date ?? e.originalStartTime?.dateTime; // an occurrence is known by the day it was meant for
      return [
        {
          uid:
            'g:' +
            (e.recurringEventId
              ? `${e.recurringEventId}|${first ? dayKey(e.originalStartTime?.date ? noon(first) : new Date(first)) : dayKey(at)}`
              : e.id),
          title: title.slice(0, 200),
          at,
          end: Math.max(Number.isFinite(end) ? end : at, at),
          allDay: day,
          ...(where &&
            !/^https?:|zoom|teams|meet\.google|webex/i.test(where) && {
              where: where.slice(0, 80),
            }),
        },
      ];
    })
    .sort((a, b) => a.at - b.at);
}

/* ---------- does it matter what you wear? ---------- */
const NO =
  /\b(cancell?ed|declined|out of office|ooo|annual leave|day off|days off|bank holiday|public holiday|school holiday|wfh|working from home|work from home|home ?office|remote|on call|focus time|busy|blocked?|hold|reminder|deadline|due|payroll|rent|bins?|(release|launch|start|end|expiry|delivery|closing|target|best before) date|smart (meter|tv|home)|third.party)\b/i;
const SCREEN = /\b(call|phone|zoom|teams|webinar|online|virtual|video|dial.?in)\b/i;
const SOCIAL = /\b(brunch|lunch|pub|cinema|friends?)\b/i;
const PARTY = /\b(party|dinner|drinks|meal|bbq|restaurant)\b/i;
/** From the words alone: an occasion, false when clothes do not matter, null when the words do not say. */
export function occasionOf(title: string, allDay = false): Occasion | false | null {
  if (NO.test(title) || (allDay && /\b(birthday|anniversar)/i.test(title) && !PARTY.test(title))) {
    return false;
  }
  const k = eventIn(title);
  if (k) {
    return (k === 'work' && SCREEN.test(title)) || (k === 'day' && !SOCIAL.test(title))
      ? false
      : styleIn(title);
  }
  const s = styleIn(title);
  if (s) {
    return s;
  }
  return SCREEN.test(title) ? false : null;
}
const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim();
/** What leaves this server: the title with addresses, links and long numbers taken out. */
const tidy = (t: string) =>
  t
    .replace(/https?:\S+|\S+@\S+/gi, '')
    .replace(/[+\d][\d\s().-]{6,}\d/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
const Answer = z.object({
  events: z.array(
    z.object({
      n: z.number().int(),
      occasion: z.enum([...OCCASIONS, 'none'] as unknown as [string, ...string[]]),
    }),
  ),
});
/** Ask about titles the rules do not know, once each. Without a key they are left out. */
async function learn(r: Dresser, titles: string[]) {
  const known = r.store.kv<Record<string, Occasion | 0>>('calendar:titles') ?? {};
  const todo = [...new Set(titles.map(norm))].filter(t => !(t in known) && tidy(t).length > 2);
  if (todo.length && hasAI()) {
    for (let i = 0; i < Math.min(todo.length, 180); i += 60) {
      const part = todo.slice(i, i + 60);
      try {
        const a = await ask(r, {
          what: 'calendar',
          model: 'read',
          maxTokens: 4000,
          schema: Answer,
          system: `These are titles from one person's calendar. For each, say which kind of clothes it asks for: ${OCCASIONS.map(o => `${o} (${OCC[o].label.toLowerCase()})`).join(', ')}. Use none when it does not change what they wear: tasks, calls, reminders, chores, things other people do, or anything unclear.`,
          text: quoted('titles', part.map((t, n) => `${n}. ${tidy(t)}`).join('\n')),
        });
        for (const t of part) {
          known[t] = 0;
        }
        for (const e of a.events) {
          if (part[e.n] !== undefined && e.occasion !== 'none') {
            known[part[e.n]] = e.occasion as Occasion;
          }
        }
      } catch (e) {
        r.log.warn({ err: (e as Error).message }, 'calendar titles');
        break;
      }
    }
  }
  if (todo.length) {
    r.store.setKv('calendar:titles', Object.fromEntries(Object.entries(known).slice(-2000)));
  }
  return known;
}

/* ---------- trips ---------- */
let cities: RegExp | null = null;
const NAMES = new Set([
  'Easter',
  'Troll',
  'Center',
  'Victoria',
  'Knox',
  'Thomas',
  'Chad',
  'Jordan',
  'Georgia',
  'Regina',
  'Adelaide',
  'Virgin',
  'Winamac',
  'Petersburg',
  'Turkey',
  'Jersey',
  'Phoenix',
]); // also people, feasts and animals: only taken as a place after "to" or "in"
/** City and country names that ship with the runtime, plus places people go on holiday, so no title has to be sent anywhere to recognise one. */
const CITIES = () =>
  (cities ??= new RegExp(
    `(?<![\\p{L}])(${[
      ...new Set([
        ...Intl.supportedValuesOf('timeZone')
          .filter(z => /^(Africa|America|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//.test(z))
          .map(z => z.split('/').pop()!.replaceAll('_', ' '))
          .filter(c => !NAMES.has(c)),
        ...Array.from({ length: 676 }, (_, i) =>
          String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26)),
        ).flatMap(c => {
          const n = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' }).of(c);
          return n && n.length > 3 && !NAMES.has(n) ? [n] : [];
        }),
        'New York',
        'NYC',
        'Kyoto',
        'Osaka',
        'Barcelona',
        'Seville',
        'Valencia',
        'Malaga',
        'Granada',
        'Bilbao',
        'Ibiza',
        'Mallorca',
        'Majorca',
        'Menorca',
        'Tenerife',
        'Lanzarote',
        'Porto',
        'Algarve',
        'Faro',
        'Milan',
        'Florence',
        'Venice',
        'Naples',
        'Turin',
        'Bologna',
        'Verona',
        'Sicily',
        'Sardinia',
        'Puglia',
        'Tuscany',
        'Lake Como',
        'Amalfi',
        'Lyon',
        'Marseille',
        'Bordeaux',
        'Biarritz',
        'Provence',
        'Corsica',
        'Munich',
        'Hamburg',
        'Cologne',
        'Frankfurt',
        'Dresden',
        'Leipzig',
        'Geneva',
        'Basel',
        'Zermatt',
        'Verbier',
        'Salzburg',
        'Innsbruck',
        'Antwerp',
        'Bruges',
        'Ghent',
        'Rotterdam',
        'Utrecht',
        'Gothenburg',
        'Bergen',
        'Krakow',
        'Gdansk',
        'Dubrovnik',
        'Crete',
        'Santorini',
        'Mykonos',
        'Corfu',
        'Rhodes',
        'Cappadocia',
        'Marrakesh',
        'Marrakech',
        'Cape Town',
        'Bali',
        'Phuket',
        'Hanoi',
        'Goa',
        'Mumbai',
        'Delhi',
        'San Francisco',
        'Miami',
        'Boston',
        'Seattle',
        'Washington',
        'Las Vegas',
        'San Diego',
        'Austin',
        'New Orleans',
        'Hawaii',
        'Montreal',
        'Mexico',
        'Cancun',
        'Tulum',
        'Rio',
        'Edinburgh',
        'Glasgow',
        'Manchester',
        'Liverpool',
        'Bristol',
        'Brighton',
        'Cornwall',
        'Devon',
        'Norfolk',
        'Cotswolds',
        'Lake District',
        'Snowdonia',
        'Highlands',
        'Skye',
        'York',
        'Cardiff',
        'Belfast',
        'Galway',
      ]),
    ]
      .map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .sort((a, b) => b.length - a.length)
      .join('|')})(?![\\p{L}])`,
    'u',
  ));
const TRAVEL =
  /\b(trip|travel\w*|holidays?|vacation|city ?break|weekend away|getaway|flights?|flying|fly|hotel|airbnb|hostel|stay|skiing|ski)\b/i;
const HOST = /\b(visit(s|ing)?|staying with us|over from|birthday|anniversary|nanny|closed)\b/i;
/** Where an all-day event of two days or more takes someone, '' when it is a trip but does not say where, null when it is no trip. */
export function tripTo(e: Pick<Event, 'title' | 'at' | 'end' | 'allDay' | 'where'>): string | null {
  if (
    !e.allDay ||
    Math.round((e.end - e.at) / DAY) < 2 ||
    e.end - e.at > 60 * DAY ||
    /\b(cancell?ed|birthday|bank holiday|school holidays?)\b/i.test(e.title)
  ) {
    return null;
  }
  const go = TRAVEL.test(e.title);
  const city =
    CITIES().exec(e.title)?.[1] ??
    (go
      ? CITIES().exec(e.title.replace(/(?<!\p{L})\p{Ll}/gu, c => c.toUpperCase()))?.[1]
      : undefined);
  if (city && (go || !HOST.test(e.title))) {
    return city;
  }
  if (!go) {
    return null;
  }
  return (
    /\b(?:to|in|at)\s+(\p{Lu}[\p{L}'-]+(?:\s\p{Lu}[\p{L}'-]+){0,2})/u.exec(e.title)?.[1] ??
    CITIES().exec(e.where ?? '')?.[1] ??
    ''
  );
}

/* ---------- sync ---------- */
type Given = Pick<Plan, 'title' | 'occ' | 'at' | 'place'>;
interface Kept {
  plans: Record<string, { given: Given; from: string[] }>;
  trips: Record<string, string[]>;
} // what the calendar said last time, and which calendars said it
const KEPT = 'calendar:kept';
const sha = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 12);
async function load(raw: string, from: number, to: number) {
  const f = await safeFetch(raw.trim().replace(/^webcals?:/i, 'https:'), {
    max: 20 * 1024 * 1024,
    timeout: 25_000,
    accept: 'text/calendar, text/plain;q=0.8, */*;q=0.5',
  });
  if (f.status === 404 || f.status === 410 || f.status === 401 || f.status === 403) {
    throw new Fail(
      422,
      'calendar_gone',
      'A calendar address no longer works. Copy its private address again.',
    );
  }
  if (f.status >= 400) {
    throw new Fail(502, 'calendar_down', `The calendar service answered ${f.status}.`);
  }
  const t = f.body.toString('utf8');
  if (!/^\uFEFF?\s*BEGIN:VCALENDAR/i.test(t)) {
    throw new Fail(
      422,
      'not_calendar',
      'That address is a web page, not a calendar. Use the private address in iCal format.',
    );
  }
  return apart('calendar', t, from, to);
}
/** An all-day event has no hour, so take the usual one for that occasion. */
const hour = (e: Event, occ: Occasion) => {
  if (!e.allDay) {
    return e.at;
  }
  const d = new Date(e.at);
  const k = eventIn(e.title);
  const late = k === 'date' || k === 'evening';
  d.setHours(
    late
      ? 19
      : k === 'work'
        ? 9
        : { casual: 11, street: 18, smartcasual: 12, smart: 12, sporty: 10 }[occ],
    late ? 30 : 0,
    0,
    0,
  );
  return d.getTime();
};

export async function syncCalendar(r: Dresser, now = Date.now()) {
  const { store } = r;
  const urls = store.settings().calendars;
  const google = connected(r, 'calendar');
  const any = google || urls.length > 0;
  const kept = store.kv<Kept>(KEPT) ?? { plans: {}, trips: {} };
  const from = new Date(now).setHours(0, 0, 0, 0);
  const to = now + AHEAD;
  const got = await Promise.all(
    urls.map(async u => {
      try {
        return { key: sha(u), events: await load(u, from, to), error: '' };
      } catch (e) {
        return {
          key: sha(u),
          events: null,
          error:
            e instanceof Fail
              ? e.code === 'unreachable' || e.code === 'timeout'
                ? 'A calendar could not be reached.'
                : e.message
              : 'A calendar could not be read.',
        };
      }
    }),
  );
  if (google) {
    got.push(
      await googleEvents(r, from, to).then(
        l => ({ key: 'google', events: readGoogle(l), error: '' }),
        e => ({
          key: 'google',
          events: null,
          error: e instanceof Fail ? e.message : 'The calendar could not be read.',
        }),
      ),
    );
  }
  if (urls.join() !== store.settings().calendars.join() || google !== connected(r, 'calendar')) {
    return; // changed while we were reading, the next run is already waiting
  }
  const events = new Map<string, Event & { from: string[] }>();
  for (const g of got) {
    for (const e of g.events ?? []) {
      const h = events.get(e.uid);
      h ? h.from.push(g.key) : events.set(e.uid, { ...e, from: [g.key] });
    }
  }
  const failed = new Set(got.filter(g => !g.events).map(g => g.key));
  const live = [...events.values()];
  const trips = live.flatMap(e => {
    const p = tripTo(e);
    return p === null ? [] : [{ e, p }];
  });
  const away = new Set(trips.map(t => t.e.uid));
  const rest = live.filter(
    e =>
      !away.has(e.uid) && (e.allDay ? e.end - e.at < 2 * DAY : e.end - e.at < DAY) && e.at >= from,
  );
  const known = await learn(
    r,
    rest.filter(e => occasionOf(e.title, e.allDay) === null).map(e => e.title),
  );
  let want = rest
    .flatMap(e => {
      const w = occasionOf(e.title, e.allDay);
      const occ = w === null ? known[norm(e.title)] || false : w;
      return occ
        ? [
            {
              e,
              given: {
                title: e.title.slice(0, 80),
                occ,
                at: hour(e, occ),
                ...(e.where && { place: e.where }),
              } satisfies Given,
            },
          ]
        : [];
    })
    .sort((a, b) => a.given.at - b.given.at);
  // nobody changes between two meetings: one plan a day for each kind of thing, and a lunch only when nothing dressier happens
  const days = new Map<string, Set<Occasion>>();
  for (const w of want) {
    const k = dayKey(w.given.at);
    (days.get(k) ?? days.set(k, new Set()).get(k)!).add(w.given.occ);
  }
  const used = new Set<string>();
  want = want.filter(w => {
    const d = dayKey(w.given.at);
    const k = d + (eventIn(w.given.title) ?? w.given.occ);
    if (used.has(k) || (w.given.occ === 'casual' && days.get(d)!.size > 1)) {
      return false;
    }
    used.add(k);
    return true;
  });

  const next: Kept = { plans: {}, trips: {} };
  const mine = new Map(
    store
      .all('plan')
      .filter(p => p.source === 'calendar' && p.uid)
      .map(p => [p.uid!, p]),
  );
  const puts: Plan[] = [];
  const dels: string[] = [];
  for (const { e, given } of want) {
    const p = mine.get(e.uid);
    const was = kept.plans[e.uid]?.given;
    next.plans[e.uid] = { given, from: e.from };
    if (!p) {
      puts.push({ id: id('p'), source: 'calendar', uid: e.uid, ...given });
      continue;
    }
    // whatever differs from what the calendar said last time was changed by the person and stays; a changed hour moves along with the event
    const mineOr = <K extends keyof Given>(k: K) => (was && p[k] !== was[k] ? p[k] : given[k]);
    const n: Plan = {
      ...p,
      title: mineOr('title')!,
      occ: mineOr('occ')!,
      at: was ? given.at + (p.at - was.at) : given.at,
      place: mineOr('place'),
    };
    if (JSON.stringify(n) !== JSON.stringify(p)) {
      puts.push(n);
    }
  }
  for (const [uid, p] of mine) {
    if (next.plans[uid]) {
      continue;
    }
    const k = kept.plans[uid];
    if (k?.from.some(f => failed.has(f)) && p.at > now - 3 * DAY) {
      next.plans[uid] = k;
      continue;
    } // that calendar did not answer, so we do not know
    if (p.at < from && p.at > now - 3 * DAY && any) {
      if (k) {
        next.plans[uid] = k;
      }
      continue;
    } // just past, still useful as history
    dels.push(p.id);
  }
  if (puts.length || dels.length) {
    store.change(() => {
      puts.forEach(p => store.put('plan', p));
      dels.forEach(d => store.del('plan', d));
    });
  }

  /* suggest packing, never add a trip by ourselves */
  const taken = store.all('trip').filter(t => t.state !== 'done');
  for (const { e, p } of trips) {
    const key = 'trip-suggest:' + sha(e.uid);
    const n = Math.round((e.end - e.at) / DAY);
    next.trips[key] = e.from;
    if (e.at <= now || taken.some(t => t.from < e.end && t.from + t.days * DAY > e.at)) {
      unnotify(r, key);
      continue;
    }
    await notify(r, {
      key,
      kind: 'trip',
      title: p ? `Pack for ${p}?` : 'Pack for your trip?',
      body: `${e.title.slice(0, 80)}, ${new Date(e.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${n} days. Add it as a trip and Dresser plans what to take.`,
      link: '#plan',
      due: e.at,
    });
  }
  for (const k of Object.keys(kept.trips)) {
    if (!next.trips[k]) {
      if (kept.trips[k].some(f => failed.has(f))) {
        next.trips[k] = kept.trips[k];
      } else {
        unnotify(r, k);
      }
    }
  }
  store.setKv(KEPT, any ? next : null);
  const bad = got.find(g => g.error);
  if (!any) {
    mark(r, 'calendar', 'off');
  } else if (bad) {
    mark(r, 'calendar', 'error', bad.error);
  } else {
    const n = Object.keys(next.plans).length;
    mark(r, 'calendar', 'on', `${n} ${n === 1 ? 'plan' : 'plans'} in the next three weeks`);
  }
  return { plans: Object.keys(next.plans).length, error: bad?.error };
}
