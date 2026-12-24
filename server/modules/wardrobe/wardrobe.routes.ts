// The daily loop: items, wearing, coming home, laundry, plans, trips, settings.
import type { ServerResponse } from 'node:http';
import { z } from 'zod';
import { CARE_RULE_NAMES } from '../../../shared/care-rules.ts';
import {
  after,
  asStyle,
  convert,
  DAY,
  HOUR,
  isKept,
  type LoadKey,
  loadOf,
  NOT_KEPT,
  OCCASIONS,
  TYPES,
  upcoming,
  wday,
  where,
} from '../../../shared/logic.ts';
import { CARE, MACHINE, sample } from '../../../shared/sample.ts';
import { TONES } from '../../../shared/stylist.ts';
import type {
  Did,
  Item,
  Occasion,
  Outing,
  Rates,
  Settings,
  Tone,
  WearLog,
} from '../../../shared/types.ts';
import { abilities, plainFlat, plainTry } from '../../ai/abilities.ts';
import type { Module } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { me } from '../../core/user.ts';
import { serve } from '../../storage/serve.ts';
import { machine, putMachine } from '../laundry/machine.ts';
import { refreshRates } from '../planning/rates.ts';
import { DID, dayOf } from './day.ts';

const occ = z.preprocess(
  v => (typeof v === 'string' ? asStyle(v) : v),
  z.enum(OCCASIONS as [Occasion, ...Occasion[]]),
);
const str = (n: number) => z.string().trim().max(n);
const num = z.number().finite();
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const url = z
  .string()
  .url()
  .refine(u => /^https?:/.test(u))
  .or(z.literal(''));
const mid = z.string().regex(/^m[\w-]{6,40}$/);
const srcs = z.enum(['label', 'shop', 'order', 'receipt', 'photo', 'you', 'guess']);
const cm = num.min(1).max(300);
export const fitSchema = z
  .object({
    chest: cm,
    shoulder: cm,
    length: cm,
    sleeve: cm,
    waist: cm,
    hip: cm,
    rise: cm,
    inseam: cm,
    hem: cm,
  })
  .partial();
export const itemPatch = z
  .object({
    type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES], {
      error: i => (isKept({ type: String(i.input) }) ? undefined : NOT_KEPT),
    }),
    name: str(120),
    brand: str(60),
    colour: str(60),
    hex,
    pattern: z.enum(['plain', 'stripe', 'check', 'print', 'colourblock']),
    texture: z.enum([
      'jersey',
      'rib',
      'cable',
      'waffle',
      'cord',
      'twill',
      'denim',
      'oxford',
      'knit',
      'melange',
      'fleece',
      'leather',
      'satin',
      'linen',
    ]),
    size: str(40),
    comp: z.array(z.object({ fibre: str(40).min(1), pct: num.min(0).max(100) })).max(12),
    care: z
      .object({
        wash: z.enum(['machine', 'wool', 'hand', 'dryclean', 'wipe']),
        temp: num.min(0).max(95).optional(),
        mild: z.boolean().optional(),
        tumble: z.boolean().optional(),
        heat: z.union([z.literal(1), z.literal(2)]).optional(),
        iron: z.union([z.literal(0), z.literal(1), z.literal(2)]),
        bleach: z.boolean(),
      })
      .nullable(),
    careRules: z.array(z.enum(CARE_RULE_NAMES)).max(CARE_RULE_NAMES.length).nullable(),
    origin: str(60).nullable(),
    fit: fitSchema.nullable(),
    code: str(60),
    price: num.min(0).max(1e6).nullable(),
    currency: z.string().regex(/^[A-Z]{3}$/),
    store: str(80),
    url,
    bought: num.nullable(),
    f: num.min(1).max(5).nullable(),
    warm: num.min(0).max(3).nullable(),
    after: z.enum(['laundry', 'worn', 'wardrobe']).nullable(),
    rain: z.boolean(),
    home: z.boolean(),
    sport: z.boolean(),
    tags: z.array(str(40).min(1)).max(30),
    look: str(300).nullable(),
    calls: z.array(str(60).min(1)).max(12).nullable(),
    styles: z.array(occ).max(5).nullable(),
    notes: str(2000),
    status: z.enum(['ready', 'basket', 'away', 'repair']),
    wears: z.number().int().min(0).max(999),
    photos: z
      .object({
        front: mid,
        back: mid,
        texture: mid,
        label: mid,
        labelMore: z.array(mid).max(3),
        more: z.array(mid).max(12),
        cut: mid,
        flat: mid.nullable(),
        shop: mid,
        shown: z.enum(['flat', 'cut', 'shop', 'front']),
      })
      .partial(),
    src: z.partialRecord(
      z.enum([
        'name',
        'brand',
        'type',
        'colour',
        'comp',
        'care',
        'careRules',
        'origin',
        'size',
        'price',
        'fit',
        'code',
        'look',
        'styles',
      ]),
      srcs,
    ),
  })
  .partial();
const clean = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined)) as any;
export const blank = (now = Date.now()): Item => ({
  id: id('i'),
  type: 'tee',
  name: '',
  brand: '',
  colour: '',
  hex: '#8a8d94',
  pattern: 'plain',
  texture: 'jersey',
  size: '',
  comp: [],
  tags: [],
  status: 'ready',
  wears: 0,
  total: 0,
  photos: {},
  src: {},
  created: now,
  updated: now,
});

export const core: Module = r => {
  const { app, store, media, jobs, people } = r;
  const live = new Set<ServerResponse>();
  const T = { config: { tablet: true } };
  const dry = () => store.settings();
  const day = dayOf(store);
  const { settle, save, today, setDay, current, put, rest, finish } = day;
  app.get('/healthz', { config: { open: true } }, async () => {
    store.db.$client.prepare('select 1').get();
    return { ok: true };
  });
  app.get('/api/state', T, async req => {
    const s = store.state(req.role!);
    return {
      ...s,
      flatlays: s.flatlays.map(plainFlat),
      tryons: s.tryons.map(plainTry),
      can: abilities(),
      ...people.view(req.wall),
    };
  });
  app.get('/api/events', T, (req, reply) => {
    reply.hijack();
    const r = reply.raw;
    r.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    });
    const who = me();
    const send = (rev: number) => r.write(`data: ${rev}\n\n`);
    const heard = (c: { user: string; rev: number }) => {
      if (c.user === who) {
        send(c.rev);
      }
    };
    const beat = setInterval(() => r.write(': \n\n'), 25000);
    send(store.rev());
    store.on('change', heard);
    live.add(r);
    req.raw.on('close', () => {
      clearInterval(beat);
      store.off('change', heard);
      live.delete(r);
    });
  });
  app.addHook('preClose', async () => {
    for (const x of live) {
      x.destroy();
    }
    app.server.closeAllConnections?.();
  });
  app.post<{ Params: { token: string } }>('/api/undo/:token', T, async req =>
    store.undo(req.params.token),
  );
  app.get<{ Params: { id: string }; Querystring: { w?: string } }>(
    '/media/:id',
    T,
    async (req, reply) => {
      if (
        req.role !== 'owner' &&
        (!store.onWall(req.params.id) ||
          ['body', 'tryon', 'receipt'].includes(media.row(req.params.id)?.kind ?? ''))
      ) {
        throw new Fail(403, 'owner_only', 'Only you can see this picture.');
      }
      return serve(req, reply, media.show(req.params.id, req.query.w ? +req.query.w : undefined), {
        'cache-control': 'private, max-age=31536000, immutable',
        vary: 'cookie' /* what the browser kept for one person is not used for the next */,
      });
    },
  );
  app.post('/api/media', async req => {
    const f = await req.file();
    if (!f) {
      throw new Fail(400, 'no_file', 'Choose a picture first.');
    }
    return {
      data: await media.save(
        await f.toBuffer(),
        String((f.fields.kind as any)?.value ?? 'photo').slice(0, 20),
      ),
    };
  });

  /* items */
  app.post('/api/items', async req => {
    const b = itemPatch.parse(req.body);
    if (!b.type || !b.name) {
      throw new Fail(400, 'invalid', 'Give it a name and a type.');
    }
    return store.change(
      () => save({ ...blank(), ...clean(b), ...(b.home && { home: true }) }),
      'Added',
    );
  });
  app.patch<{ Params: { id: string } }>('/api/items/:id', async req => {
    const b = itemPatch.parse(req.body);
    return store.change(() => {
      const i = settle(store.need('item', req.params.id));
      const n: any = {
        ...i,
        ...b,
        photos: { ...i.photos, ...b.photos },
        src: { ...i.src, ...b.src },
      };
      for (const k of Object.keys(b) as (keyof typeof b)[]) {
        if (b[k] === null) {
          delete n[k];
        }
      }
      if (n.photos.flat === null) {
        delete n.photos.flat;
      }
      if (
        n.src.look !== 'you' &&
        (['front', 'shop'] as const).some(k => b.photos?.[k] && b.photos[k] !== i.photos[k])
      ) {
        delete n.look; /* another picture, another description */
      }
      if ((['front', 'shop'] as const).some(k => b.photos?.[k] && b.photos[k] !== i.photos[k])) {
        delete n.labels;
      }
      if (
        n.src.styles !== 'you' &&
        ((b.type && b.type !== i.type) || (b.sport !== undefined && b.sport !== !!i.sport))
      ) {
        delete n.styles;
        delete n.src.styles;
      } /* it is something else now */
      if (b.status && b.status !== i.status) {
        delete n.washAt;
        delete n.load;
      }
      return save(n);
    }, 'Saved');
  });
  app.delete<{ Params: { id: string } }>('/api/items/:id', async req =>
    store.change(() => {
      store.need('item', req.params.id);
      store.del('item', req.params.id);
      day.forget(new Set([req.params.id]));
    }, 'Deleted'),
  );

  /** The same small change to many items at once, undone together. */
  app.post('/api/items/bulk', async req => {
    const b = z
      .object({
        ids: z.array(z.string()).min(1).max(500),
        set: itemPatch.pick({ home: true, status: true }).optional(),
        tag: str(40).min(1).optional(),
        untag: str(40).min(1).optional(),
        remove: z.boolean().optional(),
      })
      .parse(req.body);
    const n = b.ids.length === 1 ? '' : ` ${b.ids.length}`;
    return store.change(
      () => {
        const gone = new Set<string>();
        for (const x of b.ids) {
          const i = store.get('item', x);
          if (!i) {
            continue;
          }
          if (b.remove) {
            store.del('item', x);
            gone.add(x);
            continue;
          }
          const c = settle(i);
          const tags = c.tags.filter(t => t !== b.untag && t !== b.tag);
          save({
            ...c,
            ...b.set,
            tags: b.tag ? [...tags, b.tag].slice(0, 30) : tags,
            ...(b.set?.status &&
              b.set.status !== i.status && { washAt: undefined, load: undefined }),
          });
        }
        if (gone.size) {
          day.forget(gone);
        }
      },
      b.remove ? 'Deleted' + n : 'Saved' + n,
    );
  });
  /** "I have two of these": the same garment again, never worn. Pictures are shared, they are never altered. */
  app.post<{ Params: { id: string } }>('/api/items/:id/copy', async req =>
    store.change(() => {
      const { last: _l, washAt: _w, load: _o, swing: _s, ...i } = store.need('item', req.params.id);
      return save({ ...i, id: id('i'), status: 'ready', wears: 0, total: 0, created: Date.now() });
    }, 'Added'),
  );

  /* today: one or more outfits, and what happens to each piece afterwards. See modules/wardrobe/day.ts */
  app.post('/api/wear', T, async req => {
    const b = z
      .object({
        ids: z.array(z.string()).min(1).max(12),
        occ: occ.default('casual'),
        planId: z.string().optional(),
        change: z.boolean().optional(),
      })
      .parse(req.body);
    return store.change(
      () => {
        if (!(b.change && day.change(b.ids))) {
          day.wear(b.ids, b.occ, b.planId);
        }
      },
      b.change ? 'Changed' : 'Wearing it',
    );
  });
  app.post('/api/wear/cancel', T, async () => store.change(() => day.cancel(), 'Cancelled'));
  /** One tap on one piece. It works for today's outfits, and for anything else that hangs around worn. */
  app.post('/api/piece', T, async req => {
    const b = z
      .object({ id: z.string(), to: z.enum(DID), outing: z.string().optional() })
      .parse(req.body);
    return store.change(
      () => day.piece(b.id, b.to, b.outing),
      b.to === 'again'
        ? 'Wear again'
        : b.to === 'worn'
          ? 'Worn'
          : b.to === 'basket'
            ? 'In laundry'
            : 'Washing',
    );
  });
  app.post('/api/return', T, async req => {
    const b = z
      .object({
        outing: z.string().optional(),
        to: z.record(z.string(), z.enum([...DID, 'wash'])).default({}),
        feel: z.enum(['cold', 'right', 'warm']).optional(),
        like: z.union([z.literal(1), z.literal(-1)]).optional(),
      })
      .parse(req.body ?? {});
    return store.change(() => {
      const d = today();
      const o = b.outing ? d.find(x => x.id === b.outing) : current(d);
      if (!o) {
        throw new Fail(409, 'not_out', 'Nothing is being worn right now.');
      }
      for (const x of o.ids) {
        if (!o.did[x]) {
          const t = b.to[x];
          const i = store.get('item', x);
          if (!t) {
            rest(o, x);
          } else {
            put(
              o,
              x,
              t === 'wash' ? 'basket' : t === 'again' && i && after(i) === 'wardrobe' ? 'worn' : t,
              true,
            );
          }
        }
      }
      finish(o, { ...(b.feel && { feel: b.feel }), ...(b.like && { like: b.like }) });
      setDay(d);
      const s = store.settings();
      const p: Partial<Settings> = {};
      if (b.feel && b.feel !== 'right') {
        p.warm = Math.max(-0.6, Math.min(0.6, s.warm + (b.feel === 'cold' ? 0.08 : -0.08)));
      }
      if (b.like) {
        p.likes = { ...s.likes };
        for (const x of o.ids) {
          p.likes[x] = Math.max(-4, Math.min(4, (p.likes[x] ?? 0) + b.like));
        }
      }
      if (Object.keys(p).length) {
        store.setSettings(p);
      }
      if (!current(d)) {
        day.home();
      }
    }, 'Put away');
  });
  /** `ids`: what is worn at home from now on. `set`: what belongs to it, with what is in the laundry. `add`: one piece on top of the rest. */
  app.post('/api/home', T, async req => {
    const b = z
      .object({
        on: z.boolean().default(true),
        ids: z.array(z.string()).max(12).optional(),
        set: z.array(z.string()).max(12).optional(),
        add: z.string().optional(),
      })
      .parse(req.body);
    return store.change(
      () => {
        if (b.add) {
          return day.addHome(b.add);
        }
        if (b.on) {
          return day.home(b.ids, b.set?.filter(x => store.get('item', x)) ?? b.ids);
        }
        const d = today();
        for (const o of d) {
          if (o.home && !o.end) {
            for (const x of o.ids) {
              if (!o.did[x]) {
                rest(o, x);
              }
            }
            o.end = Date.now();
          }
        }
        setDay(d);
      },
      b.on ? 'At home' : 'Put away',
    );
  });
  jobs.every(5 * 6e4, () => day.turn(), 3000);
  app.post('/api/feedback', T, async req => {
    const b = z
      .object({ ids: z.array(z.string()).max(12), like: z.union([z.literal(1), z.literal(-1)]) })
      .parse(req.body);
    return store.change(() => {
      const l = { ...store.settings().likes };
      for (const x of b.ids) {
        l[x] = Math.max(-4, Math.min(4, (l[x] ?? 0) + b.like));
      }
      store.setSettings({ likes: l });
    }, 'Noted');
  });

  /* laundry */
  app.post('/api/laundry/basket', T, async req => {
    const b = z
      .object({ ids: z.array(z.string()).min(1).max(200), on: z.boolean() })
      .parse(req.body);
    return store.change(
      () => {
        const home = today().findLast(o => o.home && !o.end);
        for (const x of b.ids) {
          if (b.on && home?.ids.includes(x) && !home.did[x]) {
            day.piece(x, 'basket', home.id);
            continue;
          } /* a clean one goes on */
          const i = settle(store.need('item', x));
          save({ ...i, status: b.on ? 'basket' : 'ready', washAt: undefined, load: undefined });
        }
      },
      b.on ? 'In the wash basket' : 'Out of the basket',
    );
  });
  app.post('/api/laundry/start', T, async req => {
    const b = z
      .object({
        load: z.enum(['dark', 'light', 'delicate', 'wool', 'hand', 'clean', 'wipe']).optional(),
        ids: z.array(z.string()).max(200).optional(),
        minutesAgo: num.min(0).max(1440).default(0),
        /** how long the programme runs */ minutes: num.min(5).max(600).optional(),
      })
      .parse(req.body);
    const l = id('l');
    return store.change(() => {
      const set = store
        .all('item')
        .filter(i =>
          b.ids ? b.ids.includes(i.id) : i.status === 'basket' && loadOf(i) === (b.load as LoadKey),
        );
      if (!set.length) {
        throw new Fail(409, 'empty', 'There is nothing in that load.');
      }
      for (const i of set) {
        save({
          ...i,
          status: 'washing',
          washAt: Date.now() - b.minutesAgo * 6e4,
          washMin: b.minutes,
          load: l,
        });
      }
      return { n: set.length };
    }, 'Wash started');
  });
  /** Taken out of the machine. The clock says when a wash is over, but not whether somebody was there. Taken out early, it dries from now on. `load` is the id of the run. */
  app.post('/api/laundry/empty', T, async req => {
    const b = z.object({ load: z.string().max(40) }).parse(req.body);
    return store.change(() => {
      const taken = store
        .all('item')
        .filter(i => i.status === 'washing' && (i.load ?? String(i.washAt)) === b.load);
      if (!taken.length) {
        throw new Fail(409, 'empty', 'There is nothing in that load.');
      }
      const now = Date.now();
      for (const i of taken) {
        if (where(i, now, store.settings()).k === 'washing') {
          save({ ...i, washMin: Math.floor((now - i.washAt!) / 6e4) });
        }
      }
      store.setKv(
        'emptied',
        [...(store.kv<string[]>('emptied') ?? []).filter(x => x !== b.load), b.load].slice(-20),
      );
    }, 'Emptied');
  });
  app.post('/api/laundry/dry', T, async req => {
    const b = z.object({ ids: z.array(z.string()).min(1).max(200) }).parse(req.body);
    return store.change(() => {
      for (const x of b.ids) {
        const i = store.need('item', x);
        save({ ...i, status: 'ready', wears: 0, washAt: undefined, load: undefined });
      }
    }, 'Clean and put away');
  });

  /* plans and trips */
  const plan = z
    .object({
      title: str(80).min(1),
      occ,
      at: num,
      place: str(80),
      temp: num.min(-40).max(50).nullable(),
      rain: z.boolean().nullable(),
      ids: z.array(z.string()).max(12).nullable(),
      skip: z.number().int().min(0).max(50),
      hidden: z.boolean(),
    })
    .partial();
  app.post('/api/plans', async req => {
    const b = plan.required({ title: true, occ: true, at: true }).parse(req.body);
    return store.change(
      () => store.put('plan', { id: id('p'), source: 'you', ...clean(b) }),
      'Added to the plan',
    );
  });
  app.patch<{ Params: { id: string } }>('/api/plans/:id', T, async req => {
    const b = plan.parse(req.body);
    return store.change(
      () => store.put('plan', clean({ ...store.need('plan', req.params.id), ...b })),
      'Changed',
    );
  });
  app.delete<{ Params: { id: string } }>('/api/plans/:id', async req =>
    store.change(() => {
      const p = store.need('plan', req.params.id);
      p.source === 'calendar' ? store.put('plan', { ...p, hidden: true }) : store.del('plan', p.id);
    }, 'Removed'),
  );
  const trip = z
    .object({
      place: str(80).min(1),
      lat: num.nullable(),
      lon: num.nullable(),
      from: num,
      days: z.number().int().min(1).max(60),
      temp: num.min(-40).max(50).nullable(),
      rain: z.boolean().nullable(),
      acts: z.array(occ).max(60),
      packed: z.array(z.string()).max(200),
      swaps: z.record(z.string(), z.array(z.string()).max(12)).nullable(),
      laundry: z.boolean(),
      state: z.enum(['planned', 'away', 'done']),
    })
    .partial();
  app.post('/api/trips', async req => {
    const b = trip.required({ place: true, from: true, days: true }).parse(req.body);
    return store.change(
      () => store.put('trip', { id: id('t'), acts: [], packed: [], state: 'planned', ...clean(b) }),
      'Trip added',
    );
  });
  app.patch<{ Params: { id: string } }>('/api/trips/:id', async req => {
    const b = trip.parse(req.body);
    return store.change(
      () => {
        const t = store.need('trip', req.params.id);
        const n = clean({ ...t, ...b }) as typeof t;
        if (b.state === 'away' && t.state !== 'away') {
          const d = today();
          for (const o of d) {
            if (o.home && !o.end) {
              for (const x of o.ids) {
                if (!o.did[x]) {
                  rest(o, x);
                }
              }
              o.end = Date.now();
            }
          }
          setDay(d);
        }
        if (b.state === 'away' && t.state !== 'away') {
          for (const x of n.packed) {
            const i = store.get('item', x);
            if (i) {
              save({ ...settle(i), status: 'packed' });
            }
          }
        }
        if (b.state === 'done' && t.state === 'away') {
          for (const x of n.packed) {
            const i = store.get('item', x);
            if (i?.status === 'packed') {
              save({
                ...i,
                status: after(i) === 'laundry' ? 'basket' : 'ready',
                wears: after(i) === 'wardrobe' ? 0 : i.wears + 1,
                total: i.total + 1,
                last: Date.now(),
              });
            }
          }
        }
        const put = store.put('trip', n);
        if (b.state === 'done' && t.state === 'away' && !current(today())) {
          day.home();
        }
        return put;
      },
      b.state === 'away' ? 'Have a good trip' : b.state === 'done' ? 'Welcome back' : 'Changed',
    );
  });
  app.delete<{ Params: { id: string } }>('/api/trips/:id', async req =>
    store.change(() => {
      const t = store.need('trip', req.params.id);
      if (t.state === 'away') {
        for (const x of t.packed) {
          const i = store.get('item', x);
          if (i?.status === 'packed') {
            save({ ...i, status: 'ready' });
          }
        }
      }
      store.del('trip', t.id);
      if (t.state === 'away' && !current(today())) {
        day.home();
      }
    }, 'Removed'),
  );

  /* settings and sample */
  const hex = z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .nullable();
  const tone = z.enum(Object.keys(TONES) as [Tone, ...Tone[]]);
  const lookIn = z
    .object({
      skin: hex,
      hair: hex,
      eyes: hex,
      bald: z.boolean().nullable(),
      born: z
        .number()
        .int()
        .min(1900)
        .max(new Date().getFullYear() - 5)
        .nullable(),
      seems: z.enum(['younger', 'same', 'older']).nullable(),
      build: z.enum(['slim', 'average', 'athletic', 'broad', 'full']).nullable(),
      tones: z.partialRecord(tone, z.number().min(-1).max(1)).nullable(),
      note: str(500).nullable(),
      src: z
        .object({
          skin: z.enum(['photo', 'you']),
          hair: z.enum(['photo', 'you']),
          eyes: z.enum(['photo', 'you']),
          build: z.enum(['photo', 'you']),
        })
        .partial(),
      rules: z
        .array(
          z
            .object({
              id: z.string().max(40),
              say: z.enum(['never', 'love']),
              slot: z.enum(['outer', 'mid', 'top', 'bottom', 'full', 'shoes', 'extra']).optional(),
              type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]).optional(),
              tone: tone.optional(),
              cut: z.enum(['slim', 'straight', 'wide']).optional(),
              pattern: z.enum(['plain', 'stripe', 'check', 'print', 'colourblock']).optional(),
              at: num,
              from: z.literal('pictures').optional(),
            })
            .refine(
              x => x.slot || x.type || x.tone || x.cut || x.pattern,
              'Say what this is about',
            ),
        )
        .max(60),
    })
    .partial();
  const settings = z
    .object({
      name: str(60),
      place: z.object({ name: str(80), lat: num, lon: num }).nullable(),
      country: z.string().regex(/^[A-Z]{2}$/),
      currency: z.string().regex(/^[A-Z]{3}$/),
      dept: z.enum(['men', 'women', 'any']),
      dryer: z.boolean(),
      washDays: z
        .array(z.number().int().min(0).max(6))
        .max(7)
        .transform(d => [...new Set(d)].sort()),
      warm: num.min(-1).max(1),
      homeSet: z.array(z.string()).max(8),
      body: z
        .object({
          height: cm,
          chest: cm,
          waist: cm,
          hip: cm,
          shoulder: cm,
          arm: cm,
          inseam: cm,
          refs: z
            .object({
              top: z.string(),
              mid: z.string(),
              outer: z.string(),
              bottom: z.string(),
              full: z.string(),
            })
            .partial(),
        })
        .partial(),
      look: lookIn,
      sizes: z.record(str(40), str(40)),
      budget: num.min(0).nullable(),
      shops: z.array(str(80)).max(40),
      dealsEvery: z.enum(['never', 'daily', 'weekly']),
      mailEvery: z.enum(['never', 'daily', 'weekly']),
      mailShops: z.array(str(80)).max(80),
      notifyAt: z.number().int().min(0).max(23),
      ntfy: z.string().url().or(z.literal('')).nullable(),
      morning: z.boolean(),
      calendars: z.array(z.string().url()).max(5),
      onboarded: z.boolean(),
      adultConfirmed: z.boolean(),
      flatAuto: z.boolean(),
      fitAuto: z.boolean(),
    })
    .partial();
  app.patch('/api/settings', async req => {
    const b = settings.parse(req.body);
    const had = store.settings();
    const moved = b.currency !== undefined && b.currency !== had.currency;
    // the limit for finds means the same money in the new currency; without a rate there is none rather than a wrong one
    if (moved && had.budget !== undefined && b.budget === undefined) {
      await refreshRates(r).catch(() => {});
      const v = convert(had.budget, had.currency, b.currency!, store.kv<Rates>('rates'));
      b.budget = v === null ? null : Math.max(1, Math.round(v));
    }
    return store.change(() => {
      const s = store.settings();
      const n: any = { ...b };
      if (moved) {
        for (const i of store.all('item')) {
          if (i.price !== undefined && !i.currency) {
            store.put('item', { ...i, currency: had.currency }); // a price without a name for its money was in the old one
          }
        }
      }
      if (b.body) {
        n.body = b.body;
      }
      if (b.look) {
        n.look = Object.fromEntries(
          Object.entries({ ...s.look, ...b.look }).filter(([, v]) => v !== null && v !== undefined),
        );
      }
      for (const k of Object.keys(n)) {
        if (n[k] === null) {
          n[k] = undefined;
        }
      }
      store.setSettings(n);
      app.server.emit('dresser:settings', b);
    }, 'Saved');
  });
  /** Measurements without those of the sample wardrobe, and without garments that are gone. */
  const ownBody = ({ refs, ...b }: Settings['body'], left: Set<string>): Settings['body'] => {
    const { refs: _r, ...given } = sample().settings.body!;
    const kept = Object.fromEntries(Object.entries(refs ?? {}).filter(([, x]) => left.has(x)));
    const mine =
      JSON.stringify(Object.entries(b).sort()) !== JSON.stringify(Object.entries(given).sort());
    return { ...(mine && b), ...(Object.keys(kept).length && { refs: kept }) };
  };
  /** Adds what is missing and leaves everything that is there as it is, so it can be asked for again. */
  app.post('/api/sample', async () =>
    store.change(() => {
      const s = sample();
      const had = store.all('item').some(i => i.sample);
      for (const i of store.unkept()) {
        if (i.sample) {
          store.del('item', i.id);
        }
      }
      for (const i of s.items) {
        const now = store.get('item', i.id);
        if (!now) {
          store.put('item', i);
        } else if (now.sample && !now.care && CARE[i.id]) {
          store.put('item', { ...now, care: i.care, src: { ...now.src, care: i.src.care } });
        }
      }
      for (const p of s.plans) {
        if (!store.get('plan', p.id)) {
          store.put('plan', p);
        }
      }
      for (const t of s.trips) {
        if (!store.get('trip', t.id)) {
          store.put('trip', t);
        }
      }
      for (const o of s.outfits) {
        if (!store.get('outfit', o.id)) {
          store.put('outfit', o);
        }
      }
      if (!machine(r)) {
        putMachine(r, 'machine', { ...MACHINE, at: Date.now() });
      }
      if (had) {
        return;
      }
      const { refs: _r, ...mine } = store.settings().body;
      store.setSettings({
        ...s.settings,
        ...(Object.keys(mine).length && { body: store.settings().body }),
        onboarded: true,
      });
      if (!current(today())) {
        day.home(); // what is worn at home is on at once
      }
    }, 'Sample wardrobe added'),
  );
  app.delete('/api/sample', async () =>
    store.change(() => {
      const gone = new Set<string>();
      for (const i of [...store.all('item'), ...store.unkept()]) {
        if (i.sample) {
          store.del('item', i.id);
          gone.add(i.id);
        }
      }
      for (const p of store.all('plan')) {
        if (p.id.startsWith('sample-')) {
          store.del('plan', p.id);
        }
      }
      for (const t of store.all('trip')) {
        if (t.id.startsWith('sample-')) {
          store.del('trip', t.id);
        }
      }
      for (const o of store.all('outfit')) {
        if (o.id.startsWith('sample-')) {
          store.del('outfit', o.id);
        }
      }
      day.forget(gone);
      if (machine(r)?.sample) {
        putMachine(r, 'machine', null);
      }
      const s = store.settings();
      const left = new Set(store.all('item').map(i => i.id));
      store.setSettings({
        homeSet: s.homeSet.filter(x => left.has(x)),
        body: ownBody(s.body, left),
      });
      store.setKv('day', null);
      store.setKv('again', null);
    }, 'Sample removed'),
  );
  void HOUR;
  void DAY;
  void upcoming;
};
