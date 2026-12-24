// Several people on one server and in one database: nothing of one reaches another, and only addresses on the list come in.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { ask, budget, hold, needBudget } from '../../server/ai/language.ts';
import type { Dresser } from '../../server/core/context.ts';
import * as schema from '../../server/core/schema.ts';
import { as, OWNER, pretend } from '../../server/core/user.ts';
import type { State } from '../../shared/types.ts';
import { startFakeAI } from '../fakes/ai.ts';
import { MACHINE } from '../fakes/machine.ts';
import { OWNER_EMAIL, signIn } from '../fakes/session.ts';

/** Every route that Fastify registers, also those of files that do not exist yet. */
const routes = vi.hoisted(() => new Set<string>());
vi.mock('fastify', async load => {
  const m = await load<typeof import('fastify')>();
  return {
    ...m,
    default: (o: any) => {
      const a = m.default(o);
      a.addHook('onRoute', x => {
        for (const method of [x.method].flat()) {
          if (method !== 'HEAD') {
            routes.add(`${method} ${x.url}`);
          }
        }
      });
      return a;
    },
  };
});

let r: Dresser;
let dir: string;
const keep = { ...process.env };
const ends: (() => unknown)[] = [];
interface Person {
  id: string;
  email: string;
  cookie: string;
}
const call = async (
  method: string,
  url: string,
  body?: unknown,
  cookie = '',
  headers: Record<string, string> = {},
) => {
  const x = await r.app.inject({
    method: method as any,
    url,
    headers: { 'x-dresser': '1', ...(cookie && { cookie }), ...headers },
    ...(body !== undefined && { payload: body as any }),
  });
  let j: any = null;
  try {
    j = x.json();
  } catch {
    /* not JSON */
  }
  return {
    status: x.statusCode,
    body: j,
    text: x.body,
    set: [x.headers['set-cookie']]
      .flat()
      .filter(Boolean)
      .map(c => c!.split(';')[0]),
  };
};
const state = async (c: string) => (await call('GET', '/api/state', undefined, c)).body as State;
const boot = async () => {
  const { build } = await import('../../server/app.ts');
  r = await build({ db: join(dir, 'dresser.db'), dir, quiet: true });
};
const again = async () => {
  await r.app.close();
  await boot();
};
const enter = async (email: string): Promise<Person> => {
  const cookie = await signIn(r, email);
  return { cookie, email, id: (await call('GET', '/api/session', undefined, cookie)).body.who };
};
const owner = () => enter(OWNER_EMAIL);
const join2 = async (_by: Person, email = 'ben@example.com') => {
  process.env.ALLOWED_EMAILS = [process.env.ALLOWED_EMAILS, email].filter(Boolean).join(', ');
  return enter(email);
};
const pair = async (by: string, tablet = '', name?: string) => {
  const { code } = (await call('POST', '/api/tablets/code', undefined, by)).body;
  const x = await call('POST', '/api/tablets/pair', { code, ...(name && { name }) }, tablet);
  expect(x.status, x.text).toBe(200);
  return x.set.find(c => c.startsWith('dresser_wall=')) ?? tablet;
};
const picture = (c = '#26304f') =>
  sharp({ create: { width: 400, height: 500, channels: 3, background: c } })
    .jpeg()
    .toBuffer();
// here nothing may lean on the stand-in user that the other tests have
beforeEach(async () => {
  pretend();
  for (const k of [
    'ALLOWED_EMAILS',
    'TRUST_PROXY',
    'ANTHROPIC_API_KEY',
    'FAL_KEY',
    'GEMINI_API_KEY',
    'FASHN_API_KEY',
    'OPENAI_API_KEY',
    'OPENROUTER_API_KEY',
    'AI_PROVIDER',
    'IMAGE_PROVIDER',
    'DRESSER_MONTHLY_BUDGET_USD',
    'DRESSER_SECRET',
  ]) {
    delete process.env[k];
  }
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  Object.assign(process.env, {
    WEB_DIR: join(dir, 'none'),
    MODELS_DIR: join(dir, 'none'),
    DRESSER_ALLOW_PRIVATE_FETCH: 'only',
    OPEN_METEO_BASE_URL: 'http://127.0.0.1:9',
    GEOCODE_BASE_URL: 'http://127.0.0.1:9',
  });
  await boot();
});
afterEach(async () => {
  await r.app.close();
  for (const f of ends.splice(0)) {
    await f();
  }
  rmSync(dir, { recursive: true, force: true });
  process.env = { ...keep };
});

/* ---------- nothing of one reaches another ---------- */
/** One of everything, each with a word in it that must never turn up at somebody else's. Gives the ids that go into addresses and bodies. */
const furnish = (p: Person, word: string) =>
  as(p.id, async () => {
    const { store, media } = r;
    const { cookie } = p;
    const of = async (kind: string) => (await media.save(await picture(), kind)).id;
    const [front, label, body, tried, flat] = [
      await of('front'),
      await of('label'),
      await of('body'),
      await of('tryon'),
      await of('flat'),
    ];
    const now = Date.now();
    const n = word.slice(0, 3);
    await call('POST', '/api/sample', undefined, cookie);
    const base = store.need('item', 's7');
    store.change(() => {
      store.put('item', {
        ...base,
        id: n + '-item',
        name: word,
        notes: word,
        photos: { front, label },
        sample: undefined,
      });
      store.put('item', { ...base, id: n + '-shoes', type: 'sneaker', name: word });
      store.put('plan', {
        id: n + '-plan',
        title: word,
        occ: 'smartcasual',
        at: now + 36e5,
        source: 'you',
      });
      store.put('outfit', {
        id: n + '-outfit',
        name: word,
        ids: [n + '-item', n + '-shoes'],
        created: now,
      });
      store.put('trip', {
        id: n + '-trip',
        place: word,
        from: now,
        days: 3,
        acts: [],
        packed: [n + '-item'],
        state: 'planned',
      });
      store.put('draft', {
        id: n + '-draft',
        from: 'photos',
        state: 'ready',
        item: { type: 'tee', name: word, photos: { front } },
        unsure: [],
        created: now,
      });
      store.put('flatlay', {
        id: n + '-flat',
        itemId: n + '-item',
        state: 'ready',
        candidates: [{ media: flat, model: 'x', score: 1, checks: [] }],
        created: now,
      });
      store.put('tryon', {
        id: n + '-try',
        ids: [n + '-item'],
        photo: body,
        state: 'ready',
        media: tried,
        created: now,
      });
      store.put('bodyphoto', { id: body, kind: 'front', at: now });
      store.put('deal', {
        id: n + '-deal',
        title: word,
        shop: word,
        url: 'https://shop.example/x',
        price: 10,
        currency: 'GBP',
        checked: now,
        why: word,
        state: 'new',
        verified: true,
        item: { type: 'tee', name: word },
      });
      store.put('watch', {
        id: n + '-watch',
        url: 'https://shop.example/y',
        title: word,
        state: 'on',
      });
      store.put('notice', { id: n + '-notice', key: n, kind: 'wash', title: word, at: now });
      store.setSettings({
        adultConfirmed: true,
        place: { name: word, lat: 1, lon: 1 },
        ntfy: `https://ntfy.example/${word}`,
        calendars: [`https://cal.example/${word}.ics`],
        look: { note: word },
      });
    });
    r.secrets.set(
      'mail',
      JSON.stringify({ host: 'imap.example', port: 993, user: word + '@example.com', pass: word }),
    );
    r.store.setKv('chat', {
      messages: [{ id: 'c1', role: 'user', parts: [{ type: 'text', text: word }] }],
    });
    r.store.setKv('machine', {
      brand: word,
      model: word,
      spins: [],
      drawer: {},
      programmes: [],
      notes: [],
      state: 'ready',
      at: now,
    });
    const undo = (await call('PATCH', `/api/items/${n}-item`, { brand: word }, cookie)).body
      .undo as string;
    const tablet = await pair(cookie, '', word);
    return {
      word,
      user: p.id,
      email: p.email,
      item: n + '-item',
      shoes: n + '-shoes',
      plan: n + '-plan',
      trip: n + '-trip',
      outfit: n + '-outfit',
      draft: n + '-draft',
      flat: n + '-flat',
      tryon: n + '-try',
      deal: n + '-deal',
      watch: n + '-watch',
      notice: n + '-notice',
      front,
      label,
      body,
      tried,
      candidate: flat,
      undo,
      tablet,
      tabletId: store.all('tablet')[0].id,
    };
  });
type Things = Awaited<ReturnType<typeof furnish>>;
/** Which id of the other person goes into an address. */
const inUrl = (url: string, x: Things): string[] =>
  url.includes('/items/')
    ? [x.item]
    : url.includes('/outfits/')
      ? [x.outfit]
      : url.includes('/plans/')
        ? [x.plan]
        : url.includes('/trips/')
          ? [x.trip]
          : url.includes('/drafts/')
            ? [x.draft]
            : url.includes('/flatlays/')
              ? [x.flat]
              : url.includes('/body/photos/')
                ? [x.body]
                : url.includes('/tryon/')
                  ? [x.tryon]
                  : url.includes('/deals/')
                    ? [x.deal]
                    : url.includes('/watches/')
                      ? [x.watch]
                      : url.includes('/notices/')
                        ? [x.notice]
                        : url.includes('/tablets/')
                          ? [x.tabletId]
                          : url.includes('/undo/')
                            ? [x.undo]
                            : url.startsWith('/media/')
                              ? [x.front, x.label, x.body, x.tried, x.candidate]
                              : url.includes('/integrations/')
                                ? ['calendar', 'mail']
                                : ['zz9'];
const inBody = (route: string, x: Things): unknown =>
  (
    ({
      'POST /api/items': { type: 'tee', name: 'Mine', photos: { front: x.front, label: x.label } },
      'PATCH /api/items/:id': { name: 'taken' },
      'POST /api/items/bulk': { ids: [x.item], tag: 'taken' },
      'POST /api/items/:id/label': { media: x.label },
      'POST /api/wear': { ids: [x.item, x.shoes], occ: 'smartcasual', planId: x.plan },
      'POST /api/piece': { id: x.item, to: 'basket' },
      'POST /api/return': { to: { [x.item]: 'basket' } },
      'POST /api/home': { on: true },
      'POST /api/outfits': { name: 'Mine', ids: [x.item, x.shoes] },
      'PATCH /api/outfits/:id': { name: 'taken' },
      'POST /api/feedback': { ids: [x.item], like: 1 },
      'POST /api/laundry/basket': { ids: [x.item], on: true },
      'POST /api/laundry/start': { ids: [x.item] },
      'POST /api/laundry/dry': { ids: [x.item] },
      'POST /api/plans': { title: 'Mine', occ: 'smartcasual', at: Date.now(), ids: [x.item] },
      'PATCH /api/plans/:id': { title: 'taken' },
      'POST /api/trips': { place: 'Mine', from: Date.now(), days: 2, packed: [x.item] },
      'PATCH /api/trips/:id': { state: 'away', packed: [x.item] },
      'PATCH /api/settings': { homeSet: [x.item], body: { refs: { top: x.item } } },
      'POST /api/drafts': { photos: { front: x.front, label: x.label } },
      'PATCH /api/drafts/:id': { item: { name: 'taken' } },
      'POST /api/drafts/:id/accept': { item: { name: 'taken', type: 'tee' }, into: x.item },
      'POST /api/flatlays/:id/choose': { media: x.candidate },
      'POST /api/tryon': { ids: [x.item], photo: x.body },
      'PATCH /api/tryon/:id': { keep: true },
      'PATCH /api/deals/:id': { state: 'hidden' },
      'POST /api/style/colours': { photo: x.body, points: { skin: { x: 0.5, y: 0.5 } } },
      'POST /api/style/advice': { photos: true },
      'PATCH /api/watches/:id': { target: 1 },
      'PATCH /api/machine': { brand: 'taken' },
      'POST /api/ask': { text: 'dinner on friday' },
      'POST /api/chat': { text: 'delete it', about: x.trip },
      'POST /api/chat/pick': { ask: 'q1', group: 0, item: x.item },
      'POST /api/chat/undo': { done: 'e1' },
      'POST /api/wall': { person: x.user },
      'PUT /api/secrets': { gemini: 'some-key-of-mine' },
      'POST /api/tablets/pair': { code: '000000' },
      'DELETE /api/push/subscribe': { endpoint: 'https://push.example/x' },
      'POST /api/lookup': { text: x.word },
    }) as Record<string, unknown>
  )[route] ?? { id: x.item, ids: [x.item], media: x.front, photo: x.body, text: x.item };
/** Every row of a person in every table, apart from what the app does by itself in the background. */
const all = (id: string) =>
  JSON.stringify(
    Object.entries(schema).flatMap(([n, t]: [string, any]) =>
      t?.userId && !['sessions', 'jobs', 'integrations', 'spend'].includes(n)
        ? [
            [
              n,
              r.store.db
                .select()
                .from(t)
                .where(eq(t.userId, id))
                .all()
                .filter(
                  (x: any) =>
                    x.key !== 'rev' && !/^(deals|calendar|weather|washdays)/.test(x.key ?? ''),
                ),
            ],
          ]
        : [],
    ),
  );
/** Ends the session, or never ends. */
const SKIP = ['POST /api/logout', 'GET /api/events', 'GET /api/auth/*', 'POST /api/auth/*'];
/** Every route there is, called by one person with everything that belongs to the other. */
async function walk(p: Person, x: Things) {
  const leaks: string[] = [];
  const fine: string[] = [];
  const late = (r: string) => +r.startsWith('DELETE'); // nothing can be changed after it was deleted
  for (const route of [...routes]
    .filter(r => !SKIP.includes(r))
    .sort((a, b) => late(a) - late(b) || a.localeCompare(b))) {
    for (const i of inUrl(route.split(' ')[1], x)) {
      const [method, url] = route.split(' ');
      const to = url.replace(/:\w+/g, i).replace('*', 'zz9');
      const a = await call(
        method,
        to,
        ['GET', 'HEAD'].includes(method) ? undefined : inBody(route, x),
        p.cookie,
      );
      if (a.status >= 500 && a.status !== 502 && a.status !== 503) {
        leaks.push(`${route}: ${a.status} ${a.text.slice(0, 200)}`);
      }
      if (a.status < 400) {
        fine.push(route);
      }
      if (
        a.text.replaceAll(JSON.stringify(inBody(route, x)), '').includes(x.word) &&
        route !== 'POST /api/lookup' /* says it back */
      ) {
        leaks.push(`${route} says ${x.word}: ${a.text.slice(0, 200)}`);
      }
      if (url === '/media/:id' && a.status !== 404) {
        leaks.push(`${route} ${a.status}`);
      }
    }
  }
  return { leaks, fine };
}
test('two people: every route, called with everything that belongs to the other, shows nothing and changes nothing', async () => {
  const a = await owner();
  const b = await join2(a);
  const mine = await furnish(a, 'annsecret');
  const theirs = await furnish(b, 'bensecret');
  expect(routes.size).toBeGreaterThan(75);
  // the owner keeps the list, so removing somebody from it is not tried here
  for (const [who, to, x] of [
    [b, a, mine],
    [a, b, theirs],
  ] as const) {
    const was = all(to.id);
    const { leaks, fine } = await walk(who, x);
    expect(leaks).toEqual([]);
    expect(all(to.id)).toBe(was);
    // what somebody else's id got into is this person's own list, and it leads nowhere
    expect(fine.length).toBeGreaterThan(20);
    for (const f of ['PATCH /api/items/:id', 'POST /api/undo/:token', 'GET /media/:id']) {
      expect(fine).not.toContain(f);
    }
    expect(JSON.stringify(await state(who.cookie))).not.toContain(x.word);
  }
  // the same calls do work for the person themselves, so the walk above really tried something
  const { fine } = await walk(a, await furnish(a, 'annagain1'));
  for (const x of [
    'PATCH /api/items/:id',
    'POST /api/items/bulk',
    'POST /api/wear',
    'PATCH /api/plans/:id',
    'PATCH /api/trips/:id',
    'PATCH /api/tryon/:id',
    'PATCH /api/deals/:id',
    'PATCH /api/watches/:id',
    'DELETE /api/body/photos/:id',
    'DELETE /api/tablets/:id',
    'POST /api/notices/:id/dismiss',
    'GET /api/secrets',
  ]) {
    expect(fine, x).toContain(x);
  }
}, 60_000);
test('without a user nothing can be read or written, wherever it is asked from', () => {
  for (const f of [
    () => r.store.all('item'),
    () => r.store.kv('settings'),
    () => r.store.settings(),
    () => r.store.change(() => r.store.setKv('x', 1)),
    () => r.secrets.get('mail'),
    () => r.jobs.add('x'),
  ]) {
    expect(f).toThrow('Nobody is signed in');
  }
});
test('everybody hears their own changes and not those of others', async () => {
  const a = await owner();
  const b = await join2(a);
  await r.app.listen({ port: 0, host: '127.0.0.1' });
  const at = `http://127.0.0.1:${(r.app.server.address() as any).port}`;
  const c = new AbortController();
  const seen: string[] = [];
  const x = await fetch(at + '/api/events', { headers: { cookie: b.cookie }, signal: c.signal });
  (async () => {
    const d = new TextDecoder();
    for await (const y of x.body as any) {
      seen.push(d.decode(y));
    }
  })().catch(() => {});
  await expect.poll(() => seen.length).toBe(1);
  await call('POST', '/api/sample', undefined, a.cookie);
  await new Promise(ok => setTimeout(ok, 150));
  expect(seen).toHaveLength(1);
  await call('POST', '/api/items', { type: 'tee', name: 'x' }, b.cookie);
  await expect.poll(() => seen.length).toBeGreaterThan(1);
  c.abort();
});
test('only the cookie says who is calling', async () => {
  const a = await owner();
  const b = await join2(a);
  await call('POST', '/api/items', { type: 'tee', name: 'annsecret' }, a.cookie);
  for (const headers of [
    {
      'x-user': OWNER,
      'x-dresser-user': OWNER,
      'x-forwarded-user': OWNER,
      me: OWNER,
      role: 'owner',
    },
  ] as Record<string, string>[]) {
    const s = await call('GET', '/api/state?me=owner&who=owner', undefined, b.cookie, headers);
    expect(s.status).toBe(200);
    expect(s.text).not.toContain('annsecret');
    expect((await call('GET', '/api/state', undefined, '', headers)).status).toBe(401);
  }
  // a cookie that was changed is no cookie
  const forged = b.cookie.replace(/=.{6}/, '=AAAAAA');
  expect((await call('GET', '/api/state', undefined, forged)).status).toBe(401);
  // a page that somebody else left open can only be refused by what it says, never let in
  for (const [c, page, is] of [
    [b.cookie, OWNER, 409],
    [b.cookie, b.id, 200],
    [a.cookie, b.id, 409],
    ['', OWNER, 401],
  ] as const) {
    expect(
      (await call('POST', '/api/items', { type: 'tee', name: 'y' }, c, { 'x-dresser-who': page }))
        .status,
      `${page} ${is}`,
    ).toBe(is);
  }
});
test('work in the background is done for whoever asked, and heavy work one at a time with everybody getting a turn', async () => {
  const a = await owner();
  const b = await join2(a);
  let now = 0;
  let most = 0;
  const order: string[] = [];
  r.jobs.on(
    't.heavy',
    async p => {
      most = Math.max(most, ++now);
      order.push(p.n);
      await new Promise(ok => setTimeout(ok, 30));
      r.store.change(() => r.store.setKv('t', p.n));
      now--;
    },
    { lane: 'cpu' },
  );
  r.jobs.start();
  for (let i = 0; i < 3; i++) {
    for (const p of [a, b]) {
      as(p.id, () => r.jobs.add('t.heavy', { n: p.email[0] }));
    }
  }
  await expect.poll(() => order.length, { timeout: 5000 }).toBe(6);
  expect(most).toBe(1);
  expect(order.join('')).toMatch(/^(ab){3}$|^(ba){3}$/);
  await r.jobs.idle();
  expect(as(a.id, () => r.store.kv('t'))).toBe('a');
  expect(as(b.id, () => r.store.kv('t'))).toBe('b');
  const turns: string[] = [];
  r.jobs.every(
    6e5,
    () => {
      turns.push(r.store.settings().country + (r.store.kv('t') as string));
    },
    1,
  );
  await expect.poll(() => turns.join()).toBe('GBa,GBb');
});
test('one washing machine for the home: the next person takes over what was read, and changes to it stay their own', async () => {
  const a = await owner();
  const b = await join2(a);
  const home = async (p: Person) =>
    (await call('GET', '/api/machine/home', undefined, p.cookie)).body.data;
  expect(await home(b)).toEqual([]);
  as(a.id, () => r.store.change(() => r.store.setKv('machine', MACHINE)));
  expect(await home(b)).toEqual([{ brand: 'Norda', model: 'WX 840' }]);
  expect(await home(a)).toEqual([]);
  expect(
    (await call('POST', '/api/machine/home', { brand: 'Norda', model: 'other' }, b.cookie)).status,
  ).toBe(404);
  expect(
    (await call('POST', '/api/machine/home', { brand: 'Norda', model: 'WX 840' }, b.cookie)).status,
  ).toBe(200);
  expect((await state(b.cookie)).machine).toMatchObject({ state: 'ready' });
  await call('PATCH', '/api/machine', { programmes: [] }, b.cookie);
  expect((await state(a.cookie)).machine!.programmes).toHaveLength(MACHINE.programmes.length);
});

/* ---------- who may come in ---------- */
test('only OWNER_EMAIL and ALLOWED_EMAILS come in, and that is decided on the server alone', async () => {
  const a = await owner();
  await expect(signIn(r, 'eve@example.com')).rejects.toThrow('was not signed in');
  expect(r.people.all()).toHaveLength(1);
  process.env.ALLOWED_EMAILS = ' Ben@Example.com ;zoe@example.com, not an address';
  const b = await enter('ben@example.com');
  await call('POST', '/api/items', { type: 'tee', name: 'Ben tee' }, b.cookie);
  const t = await pair(b.cookie);
  expect((await state(t)).items).toHaveLength(1);
  for (const c of [a.cookie, b.cookie]) {
    for (const [m, u] of [
      ['GET', '/api/people'],
      ['POST', '/api/people'],
      ['POST', '/api/people/remove'],
    ]) {
      expect(
        (await call(m, u, m === 'GET' ? undefined : { email: 'eve@example.com' }, c)).status,
        u,
      ).toBe(404);
    }
  }
  for (const e of ['not', 'an', 'address', '']) {
    await expect(signIn(r, e)).rejects.toThrow();
  }
  // off the list: out with the next request, and tablets with the next start
  process.env.ALLOWED_EMAILS = 'zoe@example.com';
  expect((await call('GET', '/api/state', undefined, b.cookie)).status).toBe(401);
  await again();
  for (const c of [b.cookie, t]) {
    expect((await call('GET', '/api/state', undefined, c)).status).toBe(401);
  }
  await expect(signIn(r, 'ben@example.com')).rejects.toThrow();
  expect((await state(a.cookie)).items).toEqual([]);
  // the wardrobe is still there when they are let in again, but the old sign-in is not
  process.env.ALLOWED_EMAILS = 'ben@example.com';
  expect((await call('GET', '/api/state', undefined, b.cookie)).status).toBe(401);
  const back = await enter('ben@example.com');
  expect(back.id).toBe(b.id);
  expect((await state(back.cookie)).items.map(i => i.name)).toEqual(['Ben tee']);
});
test('a new OWNER_EMAIL hands over the wardrobe and shuts the old address out', async () => {
  const a = await owner();
  await call('POST', '/api/items', { type: 'tee', name: 'Mine' }, a.cookie);
  await again();
  expect((await state(a.cookie)).items, 'everything is there after a restart').toHaveLength(1);
  process.env.OWNER_EMAIL = 'New@Example.com';
  await again();
  expect((await call('GET', '/api/state', undefined, a.cookie)).status).toBe(401);
  await expect(signIn(r, OWNER_EMAIL)).rejects.toThrow();
  const n = await enter('new@example.com');
  expect(n.id).toBe(OWNER);
  expect((await state(n.cookie)).items.map(i => i.name)).toEqual(['Mine']);
  expect((await state(n.cookie)).me).toMatchObject({ email: 'new@example.com', admin: true });
  // an address that already has a wardrobe here cannot become the owner by accident
  await join2(n);
  process.env.OWNER_EMAIL = 'ben@example.com';
  await r.app.close();
  await expect(boot()).rejects.toThrow('OWNER_EMAIL belongs to somebody');
  process.env.OWNER_EMAIL = 'new@example.com';
  await boot();
});
test('a link from the server works once and only for an address on the list; nobody can ask for one from outside', async () => {
  const { oneTime } = await import('../../server/modules/session/auth.ts');
  const token = await oneTime(r.auth, OWNER_EMAIL);
  const go = () => call('GET', `/api/auth/magic-link/verify?token=${token}&callbackURL=%2F`);
  expect((await go()).set.some(c => c.startsWith('dresser.session_token='))).toBe(true);
  expect((await go()).set.some(c => /^dresser\.session_token=./.test(c))).toBe(false);
  for (const u of [
    '/api/auth/sign-in/magic-link',
    '/api/auth/sign-in/email',
    '/api/auth/sign-up/email',
  ]) {
    expect([400, 404], u).toContain(
      (
        await call('POST', u, {
          email: OWNER_EMAIL,
          password: 'long enough',
          name: 'x',
          callbackURL: '/',
        })
      ).status,
    );
  }
  expect(r.store.db.select().from(schema.verifications).all()).toHaveLength(0);
});

/* ---------- keys and money ---------- */
const AI =
  /anthropic|claude|openai|gpt|gemini|google\/|openrouter|fashn|\bfal\b|sk-ant|-from-the-server/i;
test('the AI keys of the deployment work for everybody, and nobody sees, enters or changes them in the app', async () => {
  await r.app.close();
  Object.assign(process.env, {
    ANTHROPIC_API_KEY: 'sk-ant-from-the-server',
    GEMINI_API_KEY: 'gem-from-the-server',
  });
  await boot();
  const a = await owner();
  const b = await join2(a);
  as(a.id, () =>
    r.secrets.set(
      'mail',
      JSON.stringify({ host: 'x', user: 'ann@example.com', pass: 'annsecret' }),
    ),
  );
  for (const p of [a, b]) {
    for (const u of ['/api/state', '/api/secrets', '/api/system']) {
      const x = await call('GET', u, undefined, p.cookie);
      expect(x.text, `${p.email} ${u}`).not.toMatch(AI);
      expect(x.text).not.toContain('annsecret');
    }
    for (const body of [
      { anthropic: 'sk-ant-mine' },
      { openai: 'x' },
      { fal: 'x' },
      { gemini: null },
    ]) {
      expect(
        (await call('PUT', '/api/secrets', body, p.cookie)).status,
        JSON.stringify(body),
      ).toBeGreaterThanOrEqual(400);
    }
    expect(
      (await call('PATCH', '/api/settings', { models: { flat: 'x' } }, p.cookie)).text,
    ).not.toContain('models');
    expect((await state(p.cookie)).settings).not.toHaveProperty('models');
    for (const u of ['/api/usage', '/api/images/models']) {
      expect((await call('GET', u, undefined, p.cookie)).status, u).toBe(404);
    }
  }
  // what belongs to a person is never lent
  for (const k of ['mail', 'calendar', 'ntfy', 'vapid'] as const) {
    expect(
      as(b.id, () => r.secrets.get(k)),
      k,
    ).toBeNull();
  }
  const key = async (c: string) => (await call('GET', '/api/push/key', undefined, c)).body.key;
  expect(await key(a.cookie)).not.toBe(await key(b.cookie));
});
test('one monthly limit for everybody together, and it says when it goes on, not what it costs', async () => {
  process.env.DRESSER_MONTHLY_BUDGET_USD = '10';
  process.env.ANTHROPIC_API_KEY = 'fake';
  const a = await owner();
  const b = await join2(a);
  as(a.id, () => r.store.spend('label', 4));
  as(b.id, () => r.store.spend('label', 5));
  expect(budget(r)).toMatchObject({ spent: 9, left: 1, reached: false });
  const free = as(b.id, () => hold(r, 1));
  for (const p of [a, b]) {
    expect(() => as(p.id, () => needBudget(r))).toThrow(/until the 1st/);
  }
  free();
  free();
  needBudget(r);
  const c = await startFakeAI();
  ends.push(() => c.close());
  process.env.ANTHROPIC_BASE_URL = c.url;
  c.answers.t = { ok: true };
  const was = r.people.spent(0);
  await as(b.id, () => ask(r, { what: 't', text: 'x', schema: z.object({ ok: z.boolean() }) }));
  expect(r.people.spent(0)).toBeGreaterThan(was);
  expect(as(a.id, () => r.store.spent(0))).toBe(4);
  as(a.id, () => r.store.spend('label', 1));
  let said = '';
  try {
    needBudget(r);
  } catch (e) {
    said = (e as Error).message;
  }
  expect(said).toMatch(/until the 1st/);
  expect(said).not.toMatch(/\$|10|limit/);
});
test('photos of a person go only where they agreed to: another service means asking again', async () => {
  process.env.FAL_KEY = 'x';
  await again();
  const a = await owner();
  expect((await call('GET', '/api/ai/where', undefined, a.cookie)).body.data.tryon).toBeTruthy();
  await call('PATCH', '/api/settings', { adultConfirmed: true }, a.cookie);
  await again();
  expect((await state(a.cookie)).settings.adultConfirmed, 'the same service').toBe(true);
  delete process.env.FAL_KEY;
  process.env.OPENAI_API_KEY = 'x';
  await again();
  expect((await state(a.cookie)).settings.adultConfirmed).toBe(false);
});

/* ---------- one tablet for two ---------- */
test('a tablet shows the wall of each person it is paired with, one at a time', async () => {
  const a = await owner();
  const b = await join2(a);
  const zoe = await join2(a, 'zoe@example.com');
  for (const [p, n] of [
    [a, 'Ann'],
    [b, 'Ben'],
  ] as const) {
    r.store.db.update(schema.users).set({ name: n }).where(eq(schema.users.id, p.id)).run();
    await call('POST', '/api/items', { type: 'tee', name: n + ' tee' }, p.cookie);
  }
  const t = await pair(a.cookie, '', 'Hall');
  const names = async () => (await state(t)).items.map(i => i.name);
  const wall = async () => (await state(t)).wall?.map(w => w.name + (w.on ? '*' : '')).join();
  expect(await wall(), 'others here could be added').toBe('Ann*');
  expect(await pair(b.cookie, t), 'the tablet keeps its cookie').toBe(t);
  expect(await wall()).toBe('Ann,Ben*');
  expect(await names()).toEqual(['Ben tee']);
  expect((await state(b.cookie)).tablets[0].name).toBe('Hall');
  const [a1] = (await state(a.cookie)).items;
  const [b1] = (await state(b.cookie)).items;
  expect(
    (await call('POST', '/api/piece', { id: a1.id, to: 'basket' }, t)).status,
    'not while it shows Ben',
  ).toBe(404);
  await call('POST', '/api/piece', { id: b1.id, to: 'basket' }, t);
  expect((await state(b.cookie)).items[0].status).toBe('basket');
  expect((await call('POST', '/api/wall', { person: a.id }, t)).status).toBe(200);
  expect(await names()).toEqual(['Ann tee']);
  expect((await call('POST', '/api/wall', { person: zoe.id }, t)).status, 'never paired').toBe(404);
  expect(
    (await call('POST', '/api/wall', { person: b.id }, a.cookie)).status,
    'a phone is not a tablet',
  ).toBe(400);
  for (const u of ['/api/people', '/api/secrets', '/api/export']) {
    expect((await call('GET', u, undefined, t)).status, u).toBe(403);
  }
  // pictures: only those on the wall that is showing
  const m = (p: Person, id: string) =>
    as(p.id, async () => {
      const x = await r.media.save(await picture(), 'front');
      r.store.change(() =>
        r.store.put('item', { ...r.store.need('item', id), photos: { front: x.id } }),
      );
      return x.id;
    });
  const [pa, pb] = [await m(a, a1.id), await m(b, b1.id)];
  const see = async (i: string) => (await call('GET', '/media/' + i, undefined, t)).status;
  expect([await see(pa), await see(pb)]).toEqual([200, 403]);
  await call('POST', '/api/wall', { person: b.id }, t);
  expect([await see(pa), await see(pb)]).toEqual([403, 200]);
  await pair(b.cookie, t);
  expect((await state(b.cookie)).tablets, 'the same code twice is still one tablet').toHaveLength(
    1,
  );
  // either can leave without taking the other along
  await call(
    'DELETE',
    '/api/tablets/' + (await state(b.cookie)).tablets[0].id,
    undefined,
    b.cookie,
  );
  expect(await names()).toEqual(['Ann tee']);
  expect((await state(a.cookie)).tablets).toHaveLength(1);
  await call(
    'DELETE',
    '/api/tablets/' + (await state(a.cookie)).tablets[0].id,
    undefined,
    a.cookie,
  );
  expect((await call('GET', '/api/state', undefined, t)).status).toBe(401);
  // and when somebody is taken off the list, the tablet goes on with whoever is left
  const u = await pair(a.cookie);
  await pair(b.cookie, u);
  process.env.ALLOWED_EMAILS = '';
  await again();
  expect((await state(u)).who).toBe(OWNER);
});
