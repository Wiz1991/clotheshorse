import { describe, expect, it } from 'vitest';
import { DAY, HOUR, pieces, upcoming, upper } from '../../shared/logic.ts';
import { sample } from '../../shared/sample.ts';
import type { Item, Occasion, State } from '../../shared/types.ts';
import { onNow, picked, tabsOf } from '../../web/src/ui/Stage.tsx';
import {
  atHome,
  fresh,
  keptBack,
  look,
  mates,
  suggest,
  usualOcc,
  washJobs,
  wday,
  whyNothing,
} from '../../web/src/ui/suggest.ts';

const at = (h: number, days = 0) => {
  const d = new Date(2026, 11, 22 + days);
  d.setHours(h, 0, 0, 0);
  return d.getTime();
}; // a Tuesday
function state(p: Partial<State> = {}, now = at(8)): State {
  const x = sample(now);
  return {
    rev: 1,
    now,
    role: 'owner',
    items: x.items,
    plans: x.plans,
    trips: x.trips,
    outfits: x.outfits,
    day: [],
    again: [],
    wearing: null,
    homeAt: null,
    log: [],
    settings: {
      country: 'GB',
      currency: 'GBP',
      dept: 'any',
      dryer: false,
      warm: 0,
      likes: {},
      sizes: {},
      shops: [],
      homeSet: [],
      body: {},
      ...x.settings,
    } as State['settings'],
    forecast: null,
    drafts: [],
    notices: [],
    deals: [],
    watches: [],
    flatlays: [],
    tryons: [],
    bodyPhotos: [],
    integrations: [],
    tablets: [],
    ...p,
  };
}
const go = (s: State, c = {}) => suggest(s, upcoming(s), { ...fresh(wday(s.now)), ...c });
const say = (t: number) => new Date(t).toISOString();

describe('today', () => {
  it('suggests something that is ready, never from the basket', () => {
    const g = go(state());
    expect(g.o).toBeTruthy();
    expect(pieces(g.o!).every(i => i.status === 'ready')).toBe(true);
  });
  it('keeps pieces back for a plan in the next days', () => {
    const s = state();
    const up = upcoming(s);
    const kept = keptBack(s, up, s.now);
    for (const r of go(s).ready) {
      for (const x of r.ids) {
        expect(kept.has(x)).toBe(false);
      }
    }
  });
  it('uses a kept piece when nothing else is ready', () => {
    const s = state();
    s.items = s.items.filter(i => ['s7', 's5', 's14', 's19', 's12'].includes(i.id));
    s.trips = [];
    const g = go(s);
    expect(g.o?.bottom?.id).toBe('s14');
    expect(g.kept.get(g.o!.top!.id)?.title).toBe('Office day');
    expect(g.kept.has('s14')).toBe(false); // trousers can be worn again
  });
  it('shows the plan of today by itself when it starts soon, and a chosen occasion instead', () => {
    const s = state();
    s.plans = [{ id: 'p', title: 'Client meeting', occ: 'smartcasual', at: at(10), source: 'you' }];
    expect(go(s).planned?.plan.id).toBe('p');
    expect(go(s, { occ: 'sporty' as Occasion }).planned).toBeNull();
  });
  it('a chosen piece stays through other suggestions, a left out slot stays empty', () => {
    const g = go(state(), { lock: { bottom: 's14', outer: null } });
    expect(g.ready.length).toBeGreaterThan(1);
    for (const r of g.ready) {
      expect(r.o.bottom?.id).toBe('s14');
      expect(r.o.outer).toBeUndefined();
    }
  });
  it('does not repeat a look already seen', () => {
    const s = state();
    const a = go(s);
    const b = go(s, { seen: [look(a.o!)] });
    expect(look(b.o!)).not.toBe(look(a.o!));
  });
  it('going out again does not start with what is on', () => {
    const s = state();
    const a = go(s).o!;
    const on: State = {
      ...s,
      wearing: { ids: pieces(a).map(i => i.id), since: s.now, occ: 'casual' as Occasion },
    };
    const pin = {
      o: Object.fromEntries(Object.entries(a).map(([k, i]) => [k, i.id])),
      temp: go(s).ctx.temp,
      rain: false,
    };
    expect(look(go(on).o!)).not.toBe(look(a));
    expect(look(go(on, { pin }).o!)).not.toBe(look(a));
  });
  it('keeps the outfit on screen through a refresh, and drops it once a piece goes in the wash', () => {
    const s = state();
    const g = go(s);
    const alt = g.ready[1].o;
    const pin = {
      o: Object.fromEntries(Object.entries(alt).map(([k, i]) => [k, i.id])),
      temp: g.ctx.temp,
      rain: false,
    };
    expect(look(go({ ...s, now: s.now + 6e4 }, { pin }).o!)).toBe(look(alt));
    expect(
      upper(
        go(
          {
            ...s,
            items: s.items.map(
              (i): Item => (i.id === upper(alt)!.id ? { ...i, status: 'basket' } : i),
            ),
          },
          { pin },
        ).o!,
      )?.id,
    ).not.toBe(upper(alt)!.id);
  });
  it('on a trip only the suitcase counts', () => {
    const s = state();
    const bag = ['s5', 's7', 's14', 's19'];
    s.items = s.items.map((i): Item => (bag.includes(i.id) ? { ...i, status: 'packed' } : i));
    s.trips = [{ ...s.trips[0], from: at(6), state: 'away', packed: bag }];
    const g = go(s);
    expect(g.trip?.place).toBe('Lisbon');
    expect(g.o).toBeTruthy();
    expect(pieces(g.o!).every(i => bag.includes(i.id))).toBe(true);
  });
});
describe('habits', () => {
  const log = (occ: Occasion, days: number[]) =>
    days.map((d, i) => ({ id: occ + i, at: at(8, d), ids: [], occ }));
  it('learns the weekday only from a clear habit', () => {
    expect(usualOcc(log('smartcasual', [-7, -14]), at(8))).toBe('smartcasual');
    expect(usualOcc(log('smartcasual', [-7]), at(8))).toBe('casual');
    expect(usualOcc(log('smartcasual', [-1, -8]), at(8))).toBe('casual');
    expect(usualOcc([...log('smartcasual', [-7, -14]), ...log('sporty', [-21, -28])], at(8))).toBe(
      'casual',
    );
  });
});
describe('when nothing works', () => {
  const why = (s: State, c = {}) => whyNothing(s, go(s, c), say);
  it('an empty wardrobe and a missing slot send you to add clothes', () => {
    expect(why(state({ items: [] })).link?.[0]).toBe('#add');
    const s = state();
    s.items = s.items.filter(i => !['s18', 's19', 's20'].includes(i.id));
    s.plans = [];
    expect(why(s).title).toBe('No shoes yet');
  });
  it('all in the basket: offers the wash and says when', () => {
    const s = state({ plans: [], trips: [] });
    s.items = s.items.map(
      (i): Item => (['s14', 's15', 's16', 's17'].includes(i.id) ? { ...i, status: 'basket' } : i),
    );
    const g = go(s);
    const w = whyNothing(s, g, say);
    expect(g.o).toBeNull();
    const until = w.title.match(/^Nothing clean until (.+)$/);
    expect(until).toBeTruthy();
    expect(Date.parse(until![1])).toBeGreaterThan(s.now + 10 * HOUR);
    expect(w.start!.length).toBeGreaterThan(0);
    expect(w.start!.every(i => i.status === 'basket')).toBe(true);
  });
  it('on a trip with nothing packed it says so, and never asks to wash what hangs at home', () => {
    const s = state();
    const trip = { ...s.trips[0], from: at(6), state: 'away' as const, packed: [] as string[] };
    s.trips = [trip];
    s.plans = [
      {
        id: 'p',
        title: 'Gallery opening',
        occ: 'smartcasual',
        at: at(19, 1),
        source: 'you',
        ids: ['s12', 's4', 's17', 's20'],
      },
    ];
    s.items = s.items.map((i): Item => (i.id === 's4' ? { ...i, status: 'basket' } : i));
    expect(why(s).title).toBe('Nothing packed');
    expect(washJobs(s, upcoming(s), 3 * DAY)).toEqual([]);
    s.trips = [{ ...trip, packed: ['s4', 's5', 's14', 's19'] }];
    for (const j of washJobs(s, upcoming(s), 3 * DAY)) {
      for (const i of [...j.items, ...j.more]) {
        expect(s.trips[0].packed).toContain(i.id);
      }
    }
  });
  it('nothing dressy enough says which piece is lacking', () => {
    const s = state({ plans: [] });
    s.items = s.items
      .filter(i => ['s1', 's2', 's14', 's18'].includes(i.id))
      .map(i => ({ ...i, f: 1.8 }));
    expect(why(s, { occ: 'smart' }).title).toBe('No top or bottoms or shoes for smart');
  });
});
describe('washing', () => {
  it('asks once per piece, for the first thing that needs it', () => {
    const s = state();
    s.plans = [
      {
        id: 'a',
        title: 'Dinner',
        occ: 'smartcasual',
        at: at(19, 2),
        ids: ['s4', 's17', 's19'],
        source: 'you',
      },
      {
        id: 'b',
        title: 'Party',
        occ: 'smartcasual',
        at: at(20, 3),
        ids: ['s4', 's14', 's19'],
        source: 'you',
      },
    ];
    s.trips = [];
    const up = upcoming(s);
    const jobs = washJobs(s, up, 5 * DAY);
    expect(jobs.filter(j => j.items.some(i => i.id === 's4'))).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ title: 'Dinner', must: true });
  });
  it('puts only the same load together', () => {
    const s = state();
    const white = s.items.find(i => i.id === 's4')!;
    const black = s.items.find(i => i.id === 's2')!;
    expect(mates(s.items, [white]).map(i => i.id)).toEqual(['s33', 's34']);
    expect(mates(s.items, [black]).map(i => i.id)).toEqual(['s15', 's32', 's35']);
  });
});
describe('at home and going out', () => {
  it('home shows what is on and what of it is in the laundry', () => {
    const s = state();
    expect(atHome(s).on).toBeUndefined();
    expect(atHome(s).items.map(i => i.id)).toEqual(['s23', 's24']);
    s.day = [{ id: 'h', at: s.now - HOUR, occ: 'casual', ids: ['s24', 's1'], did: {}, home: true }];
    expect(atHome(s).on!.id).toBe('h');
    expect(atHome(s).items.map(i => i.id)).toEqual(['s24', 's1', 's23']);
  });
  const day = (s: State, more = {}) => {
    const up = upcoming(s);
    return {
      ...suggest(s, up, { ...fresh(wday(s.now)), ...more }),
      up,
      c: { ...fresh(wday(s.now)), ...more },
    };
  };
  it('one row for all of it: home, what is planned today and still to come, and the styles', () => {
    const s = state(
      {
        plans: [
          { id: 'p', title: 'Dinner at Kiln', occ: 'smartcasual', at: at(19), source: 'you' },
          { id: 'old', title: 'Breakfast', occ: 'casual', at: at(5), source: 'you' },
          { id: 'later', title: 'Office', occ: 'smartcasual', at: at(9, 1), source: 'you' },
        ],
      },
      at(12),
    );
    const l = tabsOf(s, day(s));
    expect(l.map(x => x.key)).toEqual([
      'home',
      'plan:p',
      'casual',
      'street',
      'smartcasual',
      'smart',
      'sporty',
    ]);
    expect(l[1]).toMatchObject({ label: 'Dinner at Kiln', note: '19:00' });
    expect(picked(s, day(s), l).key, 'at home until something is picked').toBe('home');
    expect(picked(s, day(s, { occ: 'street' }), l).key).toBe('street');
    const g = day(s, { planId: 'p' });
    expect(picked(s, g, l).key).toBe('plan:p');
    expect(g.o!.shoes).toBeTruthy();
  });
  it('outside, the outfit that is on is what is shown first, and home is a tap away', () => {
    const s = state(
      { plans: [{ id: 'p', title: 'Dinner', occ: 'smartcasual', at: at(18), source: 'you' }] },
      at(19),
    );
    const o = { id: 'o', at: at(18), occ: 'smartcasual' as const, ids: ['s1', 's14'], did: {} };
    s.day = [o];
    expect(picked(s, day(s), tabsOf(s, day(s), o), o).key).toBe('smartcasual');
    expect(picked(s, day(s, { home: true }), tabsOf(s, day(s), o), o).key).toBe('home');
    const p = { ...o, planId: 'p' };
    s.day = [p];
    const l = tabsOf(s, day(s), p);
    expect(l.filter(x => x.planId)).toHaveLength(1);
    expect(picked(s, day(s), l, p).key).toBe('plan:p');
  });
});
