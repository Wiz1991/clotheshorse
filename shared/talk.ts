// What people write about trips and events, read by rules. Used where this deployment has no AI, and it only claims to know what it found: everything else comes back in `rest`.

import { asStyle, cap, DAY, EVENTS, type Event, info, parseAsk } from './logic.ts';
import type { GarmentType, Item, Occasion, Trip } from './types.ts';

/** A day somebody named: "day 2" (from 1, -1 is the last one), a day of the week (0 is Sunday; which one depends on the trip), or a date. */
export type Ref = { n: number } | { w: number } | { t: number };
export interface Doing {
  event: Event /** the style that asks for */;
  occ: Occasion;
  what: string /** on these days */;
  on?: Ref[] /** or on so many of them */;
  n?: number;
  all?: boolean;
}
export interface Said {
  /** it sounds like going away */ trip: boolean /** words that may be a town */;
  place?: string /** the morning it starts */;
  from?: number;
  days?: number /** the last day in their words, see endOf() */;
  until?: string /** so many days more, or fewer */;
  longer?: number;
  doing: Doing[];
  /** no `on`: every day */ sweat: { much: 0 | 1 | 2; on?: Ref[] }[];
  wash?: Ref[] | 'once' | 'never';
  bag?: 'hand' | 'any' /** what stays at home, in their words */;
  not: string[];
  temp?: number;
  rain?: boolean;
  drop?: boolean;
  another?: boolean /** the same as an event */;
  occ: Occasion | null;
  at: number | null /** a time of the day was said */;
  clock: boolean;
  title: string /** what was not understood */;
  rest: string[];
}
const COUNT = ['a', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const num = (s?: string) => {
  if (!s) {
    return undefined;
  }
  const w = s.trim().toLowerCase();
  const i = w === 'an' ? 0 : COUNT.indexOf(w);
  return i >= 0 ? Math.max(1, i) : /^a couple/.test(w) ? 2 : +w || undefined;
};
const N = '(?:\\d{1,2}|a couple of|an?|one|two|three|four|five|six|seven|eight|nine|ten)';
const MON =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b';
const WD = '(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\\b';
const NTH = '\\d{1,2}(?:st|nd|rd|th)';
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
/** One date, however it is written. */
const DATE = `(?:(?:the\\s+)?${NTH}(?:\\s+(?:of\\s+)?${MON})?|\\d{1,2}\\s+(?:of\\s+)?${MON}|${MON}\\s+\\d{1,2}(?:st|nd|rd|th)?\\b|(?:next\\s+|this\\s+)?${WD}|today|tomorrow)`;
const REF = `(?:days?\\s+\\d{1,2}(?:(?:\\s*,\\s*|\\s*(?:and|&)\\s*)\\d{1,2}\\b)*|the\\s+(?:${ORD.join('|')}|last)\\s+(?:day|evening|night)|${DATE})`;
const REFS = `(?:on\\s+|in\\s+the\\s+evening\\s+of\\s+|after\\s+)?${REF}(?:(?:\\s*,\\s*|\\s+and\\s+)(?:on\\s+)?${REF})*`;
const morning = (t: number) => new Date(t).setHours(8, 0, 0, 0);
const plus = (t: number, d: number) => {
  const x = new Date(t);
  x.setDate(x.getDate() + d);
  return x.getTime();
};
/** The first such day that is not before `after`. A month said elsewhere in the sentence helps: "3rd to 7th of January". */
function date(s: string, after: number, month?: number): number | null {
  const w = s.toLowerCase();
  const d0 = morning(after);
  const m = new RegExp(MON).exec(w);
  const k = m ? MONTHS.indexOf(m[0].slice(0, 3)) : month;
  const n = /\d{1,2}/.exec(w);
  if (/today/.test(w)) {
    return d0;
  }
  if (/tomorrow/.test(w)) {
    return plus(d0, 1);
  }
  if (!n) {
    const i = WEEK.indexOf(new RegExp(WD).exec(w)?.[0].slice(0, 3) ?? '');
    return i < 0 ? null : plus(d0, (i - new Date(d0).getDay() + 7) % 7);
  }
  const x = new Date(d0);
  const day = +n[0];
  if (day < 1 || day > 31) {
    return null;
  }
  for (let j = 0; j < 14; j++) {
    const c =
      k === undefined
        ? new Date(x.getFullYear(), x.getMonth() + j, day, 8)
        : new Date(x.getFullYear() + j, k, day, 8);
    if (c.getDate() === day && c.getTime() >= d0) {
      return c.getTime();
    }
  }
  return null;
}
/** How many days a trip has when it ends then: "Sunday", "the 8th". */
export const endOf = (words: string, from: number) => {
  const t = date(words, from);
  return t === null
    ? undefined
    : Math.min(60, Math.round((new Date(t).setHours(12) - new Date(from).setHours(12)) / DAY) + 1);
};
function refs(s: string | undefined, now: number): Ref[] | undefined {
  if (!s) {
    return undefined;
  }
  const out: Ref[] = [];
  for (const [w] of s.matchAll(new RegExp(REF, 'gi'))) {
    const o = ORD.findIndex(x => new RegExp(`the\\s+${x}\\s`, 'i').test(w));
    if (o >= 0) {
      out.push({ n: o + 1 });
    } else if (/the\s+last\s/i.test(w)) {
      out.push({ n: -1 });
    } else if (/^days?\s/i.test(w)) {
      for (const [n] of w.matchAll(/\d+/g)) {
        out.push({ n: +n });
      }
    } else {
      const k = /\d|today|tomorrow/i.test(w)
        ? -1
        : WEEK.indexOf(new RegExp(WD, 'i').exec(w)?.[0].slice(0, 3).toLowerCase() ?? '');
      const t = k < 0 && date(w, now);
      if (k >= 0) {
        out.push({ w: k });
      } else if (t) {
        out.push({ t });
      }
    }
  }
  return out.length ? out : undefined;
}
/** The days of a trip that are meant, from 0. Dates outside it lead nowhere. */
export const daysOf = (r: Ref[], t: Pick<Trip, 'from' | 'days'>) =>
  [
    ...new Set(
      r
        .map(x =>
          'w' in x
            ? Array.from({ length: t.days }, (_, d) =>
                new Date(new Date(t.from).setDate(new Date(t.from).getDate() + d)).getDay(),
              ).indexOf(x.w)
            : 'n' in x
              ? x.n < 0
                ? t.days - 1
                : x.n - 1
              : Math.round(
                  (new Date(x.t).setHours(12, 0, 0, 0) - new Date(t.from).setHours(12, 0, 0, 0)) /
                    DAY,
                ),
        )
        .filter(d => d >= 0 && d < t.days),
    ),
  ].sort((a, b) => a - b);

/** What people do, how it is written and what it is called. `many`: without a number it fills the trip. */
const DOING: [RegExp, Event, string, many?: boolean][] = [
  [/hik(?:es?|ing)|trek(?:king|s)?/, 'sport', 'Hiking', true],
  [/running|a run|runs|jogging/, 'sport', 'Running'],
  [/gym|work ?outs?|training/, 'sport', 'Gym'],
  [/cycling|bik(?:e|ing)/, 'sport', 'Cycling', true],
  [/climbing/, 'sport', 'Climbing', true],
  [/ski(?:ing)?|snowboarding/, 'sport', 'Skiing', true],
  [/surfing/, 'sport', 'Surfing', true],
  [/tennis|padel|football|golf|yoga/, 'sport', ''],
  [/beach|pool|swimming|snorkell?ing/, 'day', '', true],
  [/weddings?|funeral|gala|ceremony|graduation/, 'formal', ''],
  [/date night|a date/, 'date', 'Date'],
  [/dinners?|restaurants?/, 'evening', 'Dinner'],
  [/party|theatre|theater|opera|concert|drinks/, 'evening', ''],
  [/client meetings?|work|office|meetings?|conference|clients?|interview/, 'work', '', true],
  [/free|rest/, 'day', 'Free day'],
  [/sightseeing|museums?|shopping|friends|family|relaxing/, 'day', '', true],
];
const dressFor = (e: Event) => EVENTS.find(x => x[0] === e)![1];
const ACT = DOING.map(d => d[0].source).join('|');
const NICE = '(?:(?:nice|good|fancy|smart|big|small|long|short|full|whole|proper)\\s+)*';
const KINDS: [RegExp, GarmentType[]][] = [
  [/^boots?$/, ['boot']],
  [/^(trainers|sneakers)$/, ['sneaker']],
  [/^heels$/, ['heel']],
  [/^sandals$/, ['sandal']],
  [/^(loafers|smart shoes)$/, ['loafer']],
  [/^jeans$/, ['jeans']],
  [/^chinos$/, ['chinos']],
  [/^shorts$/, ['shorts']],
  [/^skirts?$/, ['skirt']],
  [/^leggings$/, ['leggings']],
  [/^(sweatpants|joggers)$/, ['sweats']],
  [/^dress(es)?$/, ['dress']],
  [/^(coats?)$/, ['coat']],
  [/^(jackets?)$/, ['jacket', 'shell']],
  [/^rain ?jackets?$/, ['shell']],
  [/^(blazers?)$/, ['blazer']],
  [/^suits?$/, ['blazer']],
  [/^(jumpers?|sweaters?|pullovers?)$/, ['knit']],
  [/^cardigans?$/, ['cardigan']],
  [/^hoodies?$/, ['hoodie']],
  [/^(knitwear|wool)$/, ['knit', 'cardigan']],
  [/^shirts?$/, ['shirt']],
  [/^(t-?shirts?|tees?)$/, ['tee']],
  [/^polos?$/, ['polo']],
  [/^roll ?necks?$/, ['roll']],
  [/^(hats?|beanies?|caps?)$/, ['beanie', 'cap']],
  [/^scar(f|ves)$/, ['scarf']],
  [/^gloves$/, ['gloves']],
];
/** Which kinds or pieces "the black jeans" are, as TripHow.not keeps them. Nothing, when nobody could tell. */
export function meant(words: string, items: Item[]): string[] {
  const w = words.toLowerCase().trim();
  const k = KINDS.find(x => x[0].test(w));
  if (k) {
    return k[1];
  }
  const ws = w
    .split(/\s+/)
    .filter(x => x.length > 1)
    .map(x => x.replace(/s$/, ''));
  return ws.length
    ? items
        .filter(i => {
          const t = `${i.name} ${i.colour} ${i.brand} ${info(i).label}`.toLowerCase();
          return ws.every(x => t.includes(x));
        })
        .map(i => i.id)
    : [];
}
const FILL = new Set(
  "i im i'm ive id we us me my our you it its it's he she they a an the this that these those on in at to for of from until till with and or then also but so please plan make add create need want would like love lets let's let go going gonna get be is am are was will ll i'll we'll shall can could might may have having has do doing there here some one two three only just really maybe probably trip trips travel travelling traveling holiday holidays vacation weekend weekends away visit visiting fly flying flight drive driving day days night nights evening week weeks morning wear pack packing clothes outfit outfits something hi hey hello thanks thank ok okay yes no not next coming day's about around what should".split(
    ' ',
  ),
);
const STOP = '¦';

/** "2027-01-05", "12/01" and "3." become dates like the others. The day comes first, unless it cannot be one. */
const spelled = (t: string) =>
  t
    .replace(/\b\d{4}-(\d{2})-(\d{2})\b/g, (_, m, d) => `${+d} ${MONTHS[+m - 1] ?? ''}`)
    .replace(/\b(\d{1,2})[/.](\d{1,2})\.?(?:[/.]?\d{4}|[/.]\d{2})?(?![\d:%°])/g, (all, a, b) => {
      const [d, m] = +b > 12 ? [b, a] : [a, b];
      return +m > 0 && +m < 13 && +d > 0 && +d < 32 ? `${+d} ${MONTHS[+m - 1]}` : all;
    })
    .replace(/\b(\d{1,2})\.(?=\s*(?:-|–|to|until|\p{L}{3}))/gu, '$1');
export function read(text: string, now = Date.now()): Said {
  text = spelled(text);
  const ask = parseAsk(text, now);
  const said: Said = {
    trip: false,
    doing: [],
    sweat: [],
    not: [],
    occ: ask.occ,
    at: ask.at,
    clock: /\b\d{1,2}(:\d{2})?\s*(am|pm)\b|\bat\s+\d{1,2}(:\d{2})?\b|\b\d{1,2}:\d{2}\b/i.test(text),
    title: ask.title,
    rest: [],
  };
  let t = ' ' + text.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
  /** What was understood is taken out, so that what is left was not. */
  const take = (re: string, fn: (...m: (string | undefined)[]) => boolean | void) => {
    t = t.replace(new RegExp(`(?<![\\w'])(?:${re})(?![\\w'])`, 'gi'), (...m) =>
      fn(
        ...m.slice(
          0,
          m.findIndex(x => typeof x === 'number'),
        ),
      ) === false
        ? m[0]
        : STOP,
    );
  };
  if (/^\s*(delete|remove|cancel|scrap)\b/i.test(t)) {
    const w = t.replace(/^\s*(delete|remove|cancel|scrap)\s+/i, '').trim();
    if (!w || /^(it|this|that|the (trip|event)|everything|all)\b/i.test(w)) {
      said.drop = true;
      return said;
    }
    said.not.push(w.replace(/^(the|my|any)\s+/i, '').replace(/[.!]+$/, ''));
    return said;
  }

  /* when */
  const end = (from: number, to: number) => {
    said.from = from;
    said.days = Math.max(
      1,
      Math.min(60, Math.round((new Date(to).setHours(12) - new Date(from).setHours(12)) / DAY) + 1),
    );
  };
  let hint: string | undefined;
  const range = (a: string, b: string) => {
    const m = [b, a, hint].map(x => new RegExp(MON, 'i').exec(x ?? '')?.[0]).find(Boolean);
    const k = m ? MONTHS.indexOf(m.toLowerCase().slice(0, 3)) : undefined;
    const from = date(a, now, k);
    const to =
      from &&
      date(
        b,
        plus(from, 1),
        new RegExp(MON, 'i').test(b)
          ? undefined
          : k !== undefined && new Date(from).getMonth() === k
            ? k
            : undefined,
      );
    if (!from || !to || to - from > 60 * DAY) {
      return false;
    }
    end(from, to);
  };
  take(`(?:in|during)\\s+(${MON})(?!\\s*\\d)`, (_, m) => {
    hint = m;
  }); // no day yet, but "the 3rd" said later belongs to it
  take(`(?:from\\s+)?(${DATE})\\s*(?:to|until|till|through|-|–|—)\\s*(${DATE})`, (_, a, b) =>
    range(a!, b!),
  );
  take(
    `(?:from\\s+)?(${MON})\\s+(\\d{1,2})\\s*(?:to|until|till|-|–|—)\\s*(\\d{1,2})`,
    (_, m, a, b) => range(`${a} ${m}`, `${b} ${m}`),
  );
  take(
    `(?:from\\s+)?(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:to|until|till|-|–|—)\\s*(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MON})`,
    (_, a, b, m) => range(`${a} ${m}`, `${b} ${m}`),
  );
  take('from\\s+(?:the\\s+)?(\\d{1,2})\\s+(?:to|until|till)\\s+(?:the\\s+)?(\\d{1,2})', (_, a, b) =>
    range(`${a}th`, `${b}th`),
  );
  take(`(this|next|the|on the)\\s+(?:coming\\s+)?weekend`, (_, w) => {
    const sat = date('saturday', now)!;
    end(
      ...((s: number) => [s, plus(s, 1)] as const)(
        w?.toLowerCase() === 'next' && sat - now < 5 * DAY ? plus(sat, 7) : sat,
      ),
    );
    said.trip ||= !said.occ;
  });

  /* how */
  take(
    `(?:i\\s+)?(?:won't|will not|don't|do not)\\s+(?:really\\s+)?sweat(?:\\s+much|\\s+a lot)?(?:\\s+(${REFS}))?`,
    (_, on) => {
      said.sweat.push({ much: 0, on: refs(on, now) });
    },
  );
  take(
    `(?:(${REFS})\\s+)?(?:(?:i|we|it|i'll|we'll|it'll|will|might|may|could|be|am|is|get|going to|usually|probably)\\s+)*(?:(very|really|quite|a bit|a little)\\s+)?sweat(?:y|ing)?(?:\\s+(a lot|lots|loads|heavily|much|a bit|a little|some))?(?:\\s+(${REFS}))?`,
    (_, a, b, c, d) => {
      said.sweat.push({
        much: /very|really|lot|load|heav|much/i.test(`${b} ${c}`) ? 2 : 1,
        on: refs(a ?? d, now),
      });
    },
  );
  take(
    "(?:(?:i|we)\\s+)?(?:can't|cannot|can not|won't|no)\\s+(?:do\\s+)?(?:any\\s+)?(?:wash(?:ing)?|laundry)(?:\\s+(?:clothes|things|there|anything))*",
    () => {
      said.wash = 'never';
    },
  );
  take(
    `(?:(?:i|we|there(?:'s| is)|can|could|will|i'll|we'll|able to|do|have|a|the|with|use)\\s+)*(?:wash(?:ing)?(?:\\s+machine)?|laundry)(?:\\s+(?:clothes|things|there|on the way|the clothes|my clothes))*(?:\\s+(${REFS}))?`,
    (_, on) => {
      said.wash = refs(on, now) ?? 'once';
    },
  );
  take(
    '(?:only\\s+|just\\s+|with\\s+)*(?:a\\s+)?(?:hand|cabin|carry-?\\s?on)(?:\\s+(?:luggage|baggage|bag|case))?(?:\\s+only)?|travell?ing light|pack(?:ing)? light',
    () => {
      said.bag = 'hand';
    },
  );
  take('(?:with\\s+)?(?:a\\s+)?(?:checked|big|hold)\\s+(?:bag|luggage|baggage|suitcase)', () => {
    said.bag = 'any';
  });
  take('(minus\\s+|-)?(\\d{1,2})\\s?(?:°\\s?c?|degrees|celsius)', (_, m, n) => {
    said.temp = +n! * (m ? -1 : 1);
  });
  take("(?:it\\s+will\\s+|it'll\\s+|it\\s+might\\s+)?(rain(?:y|ing)?|be dry|no rain)", (_, w) => {
    said.rain = /^rain/i.test(w!);
  });
  take(
    '(?:(?:an?)\\s+)?(?:other|another|different|new)\\s+(?:outfits?|clothes)|something else|shuffle',
    () => {
      said.another = true;
    },
  );
  take(
    `(?:no|without|not|leave out|skip|don't (?:want|pack|take|bring)|do not (?:want|pack|take))\\s+((?:the|my|any)\\s+)?([a-z][a-z' -]*?)((?:\\s+(?:and|or)\\s+(?:no|the|my|any)\\s+[a-z][a-z' -]*?)*)(?=\\s*(?:[,.;${STOP}]|\\band\\b|\\bon\\b|\\bbut\\b|$))`,
    (_, _a, w, more) => {
      if (!w || FILL.has(w.toLowerCase())) {
        return false;
      }
      said.not.push(
        w.trim(),
        ...(more ?? '')
          .split(/\s+(?:and|or)\s+(?:no|the|my|any)\s+/i)
          .filter(Boolean)
          .map(x => x.trim()),
      );
    },
  );

  /* what happens */
  const doing = (w: string, on: Ref[] | undefined, n: number | undefined, all?: boolean) => {
    const d = DOING.find(x => new RegExp(`^(?:${x[0].source})$`, 'i').test(w));
    if (d) {
      said.doing.push({
        event: d[1],
        occ: dressFor(d[1]),
        what: d[2] || cap(w.toLowerCase().replace(/^an? /, '')),
        ...(on ? { on } : all || (!n && d[3]) ? { all: true } : { n: n ?? 1 }),
      });
    }
  };
  take(
    `(?:(${REFS})\\s+(?:is|will be|we go|i go|for)?\\s*)?(?:a\\s+)?(${ACT})\\s+(?:trip|holiday)`,
    (_, on, w) => {
      said.trip = true;
      doing(w!, refs(on, now), undefined, !on);
    },
  );
  take(
    `(${REFS})\\s+(?:(?:is|will be|we go|i go|i'm|for|with|at the|a|an|to the|we have|i have)\\s+)*(${ACT})(?:\\s+(?:day|night))?`,
    (_, on, w) => doing(w!, refs(on, now), undefined),
  );
  take(
    `(?:(${N})\\s+)?(?:times\\s+)?${NICE}(?:(?:days?|mornings?|evenings?|nights?)\\s+(?:of\\s+|for\\s+|at\\s+(?:the\\s+)?|on\\s+(?:the\\s+)?|in\\s+(?:the\\s+)?)?)?${NICE}(?:the\\s+)?(${ACT})(?:\\s+(?:days?|tour))?(?:\\s+(?:for\\s+)?(${N})\\s+days)?(?:\\s+(every\\s+day)|\\s+(${REFS}))?`,
    (_, a, w, b, every, on) => doing(w!, refs(on, now), num(b) ?? num(a), !!every),
  );

  /* how long, and a start alone */
  take(
    `(?:(?:make it|stay|stays)\\s+)?(${N})\\s+(?:more\\s+)?(?:days?|nights?)\\s*(longer|more|extra|shorter|less|fewer)?`,
    (m, n, w) => {
      const way = w ?? (/\bmore\b/i.test(m!) ? 'more' : '');
      if (!way) {
        return false;
      }
      said.longer = num(n)! * (/^(short|less|few)/i.test(way) ? -1 : 1);
    },
  );
  take(`(?:until|till|back on|back)\\s+(${DATE})`, (_, a) => {
    said.until = a;
  });
  take(`(?:for\\s+)?(${N})\\s+(days?|nights?|weeks?)(?:\\s+trip)?`, (_, n, u) => {
    const x = num(n)!;
    if (said.days) {
      return;
    }
    said.days = Math.min(60, /^w/i.test(u!) ? x * 7 : /^n/i.test(u!) ? x + 1 : x);
  });
  take(`(?:a\\s+)?long weekend`, () => {
    said.days ??= 4;
    said.trip = true;
  });
  take('(?:a\\s+)?weekend', () => {
    said.days ??= 2;
    said.trip = true;
  });
  take(
    `(?:from\\s+|on\\s+|starting\\s+|leaving\\s+)?(${DATE})(?:\\s+(?:morning|afternoon|evening|night))?`,
    (_, a) => {
      if (said.from) {
        return false;
      }
      const d = date(a!, now);
      if (!d) {
        return false;
      }
      said.from = hint ? (date(a!, now, MONTHS.indexOf(hint.toLowerCase().slice(0, 3))) ?? d) : d;
    },
  );
  take(
    '(?:at\\s+|around\\s+)?\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)|(?:at|around)\\s+\\d{1,2}(?::\\d{2})?|\\d{1,2}:\\d{2}|tonight',
    () => {},
  );
  if (said.until && said.from) {
    const n = endOf(said.until, said.from);
    if (n) {
      said.days = n;
    }
  }
  if (
    /\b(trip|travel\w*|holidays?|vacation|fly(ing)?|flight|away|visit(ing)?|going to|off to)\b/i.test(
      t,
    ) ||
    (said.days ?? 0) > 1
  ) {
    said.trip = true;
  }

  /* where: after "to" or "in", or what stands there alone */
  const words = "[\\p{L}][\\p{L}' .-]*?(?:,\\s*\\p{Lu}[\\p{L} ]+?)?";
  const till = `(?=\\s*(?:[,.;!?${STOP}]|\\b(?:and|for|with|from|on|by|where|i|we)\\b|$))`;
  const after = (w: string) =>
    new RegExp(
      `(?:^|\\s)(?:from\\s+${words}\\s+)?(?:${w})\\s+(?!the\\s+(?:evening|morning)|(?:be|go|wear|pack|my|our|his|her|their|an?|me|us|it|them)\\b)(${words})${till}`,
      'iu',
    ).exec(t);
  const m = after('to|in|near|around|pack(?:ing)?\\s+for') ?? after('visit(?:ing)?');
  if (m) {
    said.place = m[1].replace(/^the\s+/i, '').trim();
    t = t.replace(m[0], () => ' ' + STOP + ' ');
  }
  for (const part of t.split(new RegExp(`[,.;!?${STOP}]|\\s-\\s`))) {
    const all = part.trim();
    const ws = all
      .toLowerCase()
      .split(/\s+/)
      .filter(w => !FILL.has(w) && /\p{L}/u.test(w));
    if (!ws.length) {
      continue;
    }
    const core = all
      .replace(
        /^(?:(?:and|also|then|but|so|on|in|at|to|for|the|a|an|i|we|i'm|im|is|be|going|go|trip|plan|please)\s+)+/i,
        '',
      )
      .replace(/\s+(?:and|trip|on|from|the|for|weekend)$/i, '')
      .trim();
    const n = core.split(' ').length;
    const known =
      !!said.from ||
      !!said.days; /* anything longer is no town, and is not sent to a place search */
    if (
      !said.place &&
      !said.rest.length &&
      core &&
      (/^\p{Lu}/u.test(core) ? n < 5 : n < (known ? 3 : 2))
    ) {
      said.place = core;
    } else {
      said.rest.push(all);
    }
  }
  return said;
}
/** What happens on which day. Days that were named come first; the rest is spread: sport in the middle, a dinner on the last evening there, work from the start. */
export function spread(
  doing: Doing[],
  t: Pick<Trip, 'from' | 'days'>,
  was: { acts?: Occasion[]; what?: Record<number, string> } = {},
): { acts: Occasion[]; what: Record<number, string>; lost: Doing[] } {
  const acts: Occasion[] = Array.from({ length: t.days }, (_, d) => was.acts?.[d] ?? asStyle(null));
  const what = Object.fromEntries(Object.entries(was.what ?? {}).filter(([d]) => +d < t.days));
  const lost: Doing[] = [];
  const set = (d: number, x: Doing) => {
    acts[d] = x.occ;
    what[d] = x.what;
  };
  for (const x of doing) {
    if (x.on) {
      const on = daysOf(x.on, t);
      if (!on.length) {
        lost.push(x);
      }
      for (const d of on) {
        set(d, x);
      }
    }
  }
  const inner = Array.from({ length: Math.max(0, t.days - 2) }, (_, j) => j + 1);
  const order = (e: Event) =>
    e === 'work'
      ? acts.map((_, d) => d)
      : ['evening', 'date', 'formal'].includes(e)
        ? [...inner].reverse().concat(t.days > 1 ? [0, t.days - 1] : [0])
        : [...inner, 0, ...(t.days > 1 ? [t.days - 1] : [])];
  for (const x of [...doing.filter(x => x.n), ...doing.filter(x => x.all)]) {
    const free = order(x.event).filter(d => !(d in what));
    const on = x.all
      ? x.event === 'work'
        ? free
        : free.filter(d => inner.includes(d) || t.days < 3)
      : free.slice(0, x.n);
    if (!on.length) {
      lost.push(x);
    }
    for (const d of on) {
      set(d, x);
    }
  }
  return { acts, what, lost };
}
