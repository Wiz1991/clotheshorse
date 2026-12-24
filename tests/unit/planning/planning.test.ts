// Loads, two weeks of plans, suitcases and "dinner on friday at 8".
import { describe, expect, it } from 'vitest';
import {
  after,
  availability,
  availFor,
  civil,
  DAY,
  dryText,
  dryWhen,
  HOUR,
  pack,
  parseAsk,
  pieces,
  planLoad,
  tripAt,
  turnaround,
  upcoming,
  upper,
  washTasks,
} from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { Item, Plan, State, Trip } from '../../../shared/types.ts';

const now = new Date(2026, 11, 22, 10).getTime();
const at = (d: number, h: number, m = 0) => new Date(2026, 11, 22 + d, h, m).getTime();
const base = sample(now);
const clean = base.items.map(
  (i): Item => ({
    ...i,
    status: 'ready',
    wears: 0,
    washAt: undefined,
    load: undefined,
    last: now - 20 * DAY,
  }),
);
const state = (o: Partial<State> = {}) =>
  ({
    now,
    items: clean,
    plans: [],
    trips: [],
    log: [],
    settings: { warm: 0, likes: {}, dryer: false, homeSet: [] },
    forecast: null,
    ...o,
  }) as unknown as State;
const plan = (id: string, occ: Plan['occ'], t: number, o: Partial<Plan> = {}): Plan => ({
  id,
  title: id,
  occ,
  at: t,
  source: 'you',
  ...o,
});
const trip = (o: Partial<Trip> = {}): Trip => ({
  id: 't',
  place: 'Lisbon',
  from: at(4, 9),
  days: 4,
  acts: ['casual', 'smartcasual'],
  packed: [],
  temp: 12,
  rain: false,
  state: 'planned',
  ...o,
});
const piece = (id: string, type: Item['type'], hex: string, o: Partial<Item> = {}): Item =>
  ({
    ...clean[0],
    id,
    name: id,
    type,
    hex,
    colour: id,
    total: 9,
    care: { wash: 'machine', temp: 40, tumble: true },
    comp: [],
    ...o,
  }) as Item;

describe('one load', () => {
  it('washes at the coolest label and says because of which piece', () => {
    const a = piece('a', 'tee', '#222222');
    const b = piece('b', 'chinos', '#333333', {
      care: { wash: 'machine', temp: 30, tumble: false },
    } as Partial<Item>);
    const p = planLoad('dark', [a, b]);
    expect(p.temp).toBe(30);
    expect(p.because?.id).toBe('b');
    expect(p.hang).toEqual([]);
    expect(planLoad('dark', [a, b], { dryer: true } as never).hang.map(i => i.id)).toEqual(['b']);
  });
  it('warns about dye and leaves out the smaller side', () => {
    const jeans = piece('jeans', 'jeans', '#26365c');
    const red = piece('red', 'tee', '#c01824', { total: 0 });
    const grey = piece('grey', 'hoodie', '#b4b6ba');
    const [r] = planLoad('dark', [jeans, red, grey]).risks;
    expect(r.text).toMatch(/lose dye/);
    expect(r.out.map(i => i.id)).toEqual(['grey']);
    expect(planLoad('dark', [jeans, grey]).risks[0].out.map(i => i.id)).toEqual(['jeans']);
    expect(planLoad('dark', [jeans]).risks).toEqual([]);
  });
  it('says when there is no label', () =>
    expect(
      planLoad('dark', [piece('x', 'tee', '#222222', { care: undefined, comp: undefined })])
        .risks[0].text,
    ).toMatch(/No care label/));
});

describe('two weeks', () => {
  it('keeps the same clothes on for two things of one kind on a day', () => {
    const [a, b] = upcoming(
      state({
        plans: [plan('desk', 'smartcasual', at(1, 9)), plan('lunch', 'smartcasual', at(1, 12))],
      }),
    );
    expect(b.same?.id).toBe('desk');
    expect(b.pick?.ids).toEqual(a.pick?.ids);
  });
  it('does not put the same top on two days in a row', () => {
    const [a, b] = upcoming(
      state({
        plans: [plan('mon', 'smartcasual', at(1, 9)), plan('tue', 'smartcasual', at(2, 9))],
      }),
    );
    expect(upper(a.pick!.o)!.id).not.toBe(upper(b.pick!.o)!.id);
  });
  it('takes the outfit from the suitcase while away, and washes nothing for it', () => {
    const s = state({
      trips: [trip()],
      plans: [plan('talk', 'smartcasual', at(5, 20)), plan('home', 'casual', at(7, 20))],
    });
    const [a, b] = upcoming(s);
    expect(a.away?.day).toBe(1);
    expect(a.pick?.ids).toEqual(pack(s, s.trips[0]).days[1].outfit?.ids);
    expect(a.reserve).toEqual([]);
    expect(b.away).toBeUndefined();
  });
  it('knows the hours of a trip', () => {
    const s = state({ trips: [trip()] });
    expect(tripAt(s, at(4, 8))).toBeNull();
    expect(tripAt(s, at(4, 10))?.day).toBe(0);
    expect(tripAt(s, at(7, 12))?.day).toBe(3);
    expect(tripAt(s, at(7, 19))).toBeNull();
    expect(tripAt(s, at(9, 9))).toBeNull();
  });
  it('still finds something when the wardrobe is tiny', () => {
    const few = clean.filter(i => ['s5', 's17', 's20'].includes(i.id));
    const up = upcoming(
      state({
        items: few,
        plans: [1, 2, 3].map(d =>
          plan('d' + d, 'smartcasual', at(d, 9), { temp: 21, rain: false }),
        ),
      }),
    );
    expect(up.every(p => p.pick)).toBe(true);
    expect(up.some(p => p.clash)).toBe(true);
  });
  it('asks once per state, also for a shorter span', () => {
    const s = state({
      plans: [plan('a', 'smartcasual', at(1, 9)), plan('b', 'smartcasual', at(9, 9))],
    });
    expect(upcoming(s)[0]).toBe(upcoming(s, 3)[0]);
    expect(upcoming(s, 3)).toHaveLength(1);
  });
  it('is quick with four hundred pieces', () => {
    const many = Array.from({ length: 16 }, (_, j) =>
      clean.map(i => ({ ...i, id: `${i.id}-${j}` })),
    ).flat();
    const s = state({
      items: many,
      plans: Array.from({ length: 10 }, (_, j) =>
        plan(
          'p' + j,
          (['smartcasual', 'smartcasual', 'casual', 'smartcasual'] as const)[j % 4],
          at(j + 1, 9),
        ),
      ),
    });
    const t = performance.now();
    upcoming(s);
    expect(performance.now() - t).toBeLessThan(3000);
  });
});

describe('what a plan wears is in the laundry after it', () => {
  const laundry = (ids: string[]) =>
    ids.filter(x => after(clean.find(i => i.id === x)!) === 'laundry');
  const few = clean.filter(i => ['s5', 's17', 's20'].includes(i.id));
  const warm = { temp: 21, rain: false };
  const wear = turnaround(clean.find(i => i.id === 's5')!);
  it('never wears a shirt twice while there are others, in plans and in the suitcase', () => {
    const s = state({
      plans: [
        plan('office', 'smartcasual', at(1, 9)),
        plan('smartcasual', 'smartcasual', at(3, 19)),
        plan('desk', 'smartcasual', at(4, 9)),
      ],
      trips: [trip({ from: at(6, 8), days: 3 })],
    });
    const up = upcoming(s);
    const all = [...up.map(p => p.pick!.ids), pack(s, s.trips[0]).list.map(i => i.id)]
      .map(laundry)
      .flat();
    expect(all.length).toBeGreaterThan(3);
    expect(new Set(all).size).toBe(all.length);
    expect(up.some(p => p.clash || p.answer.wash)).toBe(false);
    expect(pack(s, s.trips[0]).wash).toEqual([]);
  });
  it('says by when to wash it when there is nothing else', () => {
    const [a, b] = upcoming(
      state({
        items: few,
        plans: [
          plan('wed', 'smartcasual', at(1, 9), warm),
          plan('sat', 'smartcasual', at(4, 9), warm),
        ],
      }),
    );
    expect(a.pick!.ids).toContain('s5');
    expect(a.answer.wash).toBeNull();
    expect(b.pick!.ids).toContain('s5');
    expect(b.answer.ready).toEqual([]);
    expect(b.clash).toBeUndefined();
    expect(b.answer.wash!.need.map(i => i.id)).toEqual(['s5']);
    expect(b.answer.wash!.by).toBe(civil(at(4, 9) - wear));
    expect(b.answer.wash!.by).toBeGreaterThan(at(2, 4));
  });
  it('keeps an outfit chosen by hand and only marks it', () => {
    const ids = ['s5', 's17', 's20'];
    const s = state({
      plans: [
        plan('wed', 'smartcasual', at(1, 9), { ids }),
        plan('thu', 'smartcasual', at(2, 9), { ids }),
        plan('sat', 'smartcasual', at(4, 9), { ids }),
      ],
    });
    const [, thu, sat] = upcoming(s);
    expect(thu.pick!.ids.sort()).toEqual([...ids].sort());
    expect(thu.clash).toMatchObject({ item: { id: 's5' }, with: { title: 'wed' } });
    expect(sat.pick!.ids.sort()).toEqual([...ids].sort());
    expect(sat.clash).toBeUndefined();
    expect(sat.answer.wash!.need.map(i => i.id)).toEqual(['s5']);
    expect(availFor(s, at(4, 9), 'sat')(few[0]).k).toBe(few[0].id === 's5' ? 'wash' : 'yes');
    expect(availFor(s, at(1, 9), 'wed')(clean.find(i => i.id === 's5')!).k).toBe('yes');
  });
  it('leaves what hangs in the wardrobe or on the pile alone, and the same day too', () => {
    const s = state({
      plans: [plan('wed', 'smartcasual', at(1, 9), { ids: ['s5', 's17', 's20'] })],
    });
    const then = availFor(s, at(2, 9));
    const night = availFor(s, at(1, 20));
    for (const i of clean) {
      expect(then(i).k, i.name).toBe(i.id === 's5' ? 'no' : 'yes');
      expect(night(i).k).toBe('yes');
    }
  });
  it('counts what is on now, and not what is marked to wear again', () => {
    const o = {
      id: 'o',
      at: at(0, 9),
      occ: 'smartcasual' as const,
      ids: ['s5', 's17', 's20'],
      did: {},
    };
    const on = {
      day: [o],
      wearing: { ids: o.ids, since: o.at, occ: o.occ },
      plans: [plan('wed', 'smartcasual', at(1, 9))],
    };
    expect(upcoming(state(on))[0].pick!.ids).not.toContain('s5');
    expect(availFor(state(on), at(1, 9))(clean.find(i => i.id === 's5')!).k).toBe('no');
    expect(
      availFor(state({ ...on, day: undefined }), at(1, 9))(clean.find(i => i.id === 's5')!).k,
    ).toBe('no');
    expect(
      availFor(state({ ...on, again: ['s5'] }), at(1, 9))(clean.find(i => i.id === 's5')!).k,
    ).toBe('yes');
    expect(
      availFor(
        state({ ...on, day: [{ ...o, did: { s5: 'worn' } }] }),
        at(1, 9),
      )(clean.find(i => i.id === 's5')!).k,
    ).toBe('yes');
  });
  it('asks for the wash only once the piece has been worn', () => {
    const plans = [
      plan('wed', 'smartcasual', at(1, 9), warm),
      plan('sat', 'smartcasual', at(4, 9), warm),
    ];
    expect(washTasks(state({ items: few, plans }))).toEqual([]);
    const o = {
      id: 'o',
      at: at(1, 9),
      end: at(1, 18),
      occ: 'smartcasual' as const,
      planId: 'wed',
      ids: ['s5', 's17', 's20'],
      did: {},
    };
    const [t] = washTasks(state({ now: at(1, 19), items: few, plans, day: [o] }));
    expect(t).toMatchObject({ title: 'sat', must: true });
    expect(t.items.map(i => i.id)).toEqual(['s5']);
    expect(t.by).toBe(civil(at(4, 9) - wear));
  });
});

describe('when a wash is dry', () => {
  const wet = (id: string, washAt: number) =>
    ({ ...clean.find(i => i.id === id)!, status: 'washing', washAt, load: 'l' }) as Item;
  it.each([
    [at(0, 11), 'this morning'],
    [at(0, 14), 'this afternoon'],
    [at(0, 23, 30), 'tonight'],
    [at(1, 3, 57), 'tomorrow morning'],
    [at(1, 13), 'tomorrow afternoon'],
    [at(2, 3, 57), 'Thu morning'],
    [at(2, 19), 'Thu evening'],
    [at(8, 9), 'Wed 30 Dec morning'],
  ])('%s', (t, words) => expect(dryWhen(t, now)).toBe(words));
  it('is one text for a load, and says when some of it is dry sooner', () => {
    const shirt = wet('s5', now);
    const jeans = wet('s14', now);
    const all = dryText([shirt, jeans], now);
    expect(dryText([shirt], now)).toMatch(/^Dry [\w ]+$/);
    expect(all.replace('All dry', 'Dry')).toBe(dryText([jeans], now));
    expect(all.startsWith('All dry')).toBe(dryText([shirt], now) !== dryText([jeans], now));
    expect(dryText([shirt, shirt], now)).toBe(dryText([shirt], now));
    for (const t of [all, dryText([shirt], now)]) {
      expect(t).not.toMatch(/\d/);
    }
    expect(dryText([shirt], now + 5 * DAY)).toBe('Dry now');
  });
  it('comes back from the cleaner on a day', () =>
    expect(dryText([{ ...wet('s5', now), care: { wash: 'dryclean' } } as Item], now)).toBe(
      'Back Sat',
    ));
});

describe('a suitcase', () => {
  it('only counts what was packed once you are away', () => {
    const p = pack(state(), trip());
    const ids = p.list.map(i => i.id);
    const away = pack(
      state({
        items: clean.map(i => (ids.includes(i.id) ? { ...i, status: 'packed' as const } : i)),
      }),
      trip({ state: 'away', packed: ids }),
    );
    expect(away.list.length).toBeGreaterThan(0);
    expect(away.list.every(i => ids.includes(i.id))).toBe(true);
  });
});

describe('what was typed', () => {
  const when = (t: string) => {
    const r = parseAsk(t, now);
    const d = r.at === null ? null : new Date(r.at);
    return [
      r.occ,
      d &&
        `${d.getDate()}/${d.getMonth() + 1} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`,
      r.title,
    ];
  };
  it.each([
    ['dinner on friday at 8', 'smartcasual', '25/12 20:00', 'Dinner'],
    ['Office tomorrow', 'smartcasual', '23/12 9:00', 'Office'],
    ['wedding 9 january at 14:30', 'smart', '9/1 14:30', 'Wedding'],
    ['theatre 31 dec 19:30', undefined, '31/12 19:30', 'Theatre'],
  ])('%s', (t, occ, d, title) => {
    const r = when(t);
    if (occ) {
      expect(r[0]).toBe(occ);
    }
    expect(r[1]).toBe(d);
    expect(r[2]).toBe(title);
  });
  it('leaves the day open when none was said', () =>
    expect(parseAsk('something nice', now).at).toBeNull());
});
