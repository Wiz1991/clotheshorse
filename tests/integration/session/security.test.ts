// What someone without a login, a paired tablet, another website, a crafted email or page, and a crafted backup must not be able to do.

import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { connect, type Server as Tcp, createServer as tcp } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ZipArchive } from 'archiver';
import sharp from 'sharp';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { ask, budget } from '../../../server/ai/language.ts';
import { afford } from '../../../server/ai/picture-models.ts';
import type { Dresser } from '../../../server/core/context.ts';
import { apart } from '../../../server/core/isolate.ts';
import { publicLookup, safeFetch } from '../../../server/core/safe-fetch.ts';
import { linkIn, receiptLines } from '../../../server/modules/imports/intake.ts';
import { orderId, readOrder } from '../../../server/modules/imports/orders.ts';
import { parseProduct, shopOf } from '../../../server/modules/imports/product.ts';
import { readChart } from '../../../server/modules/imports/size-chart.ts';
import { readCalendar } from '../../../server/modules/planning/calendar.ts';
import { oneTime } from '../../../server/modules/session/auth.ts';
import type { State } from '../../../shared/types.ts';
import { startFakeClaude } from '../../fakes/claude.ts';
import { LETTERS, startFakeImap } from '../../fakes/imap.ts';
import { rig } from '../../fakes/rig.ts';
import { OWNER_EMAIL, signIn } from '../../fixtures/session.ts';

/** Every route that Fastify registers, also those of files that do not exist yet. */
const routes = vi.hoisted(() => [] as { method: string; url: string }[]);
vi.mock('fastify', async load => {
  const m = await load<typeof import('fastify')>();
  return {
    ...m,
    default: (o: any) => {
      const a = m.default(o);
      a.addHook('onRoute', x => {
        for (const method of [x.method].flat()) {
          routes.push({ method, url: x.url });
        }
      });
      return a;
    },
  };
});

let r: Dresser;
let dir: string;
let owner = '';
let tablet = '';
const keep = { ...process.env };
const open: (Server | Tcp)[] = [];
type More = { headers?: Record<string, string>; ip?: string };
const call = async (method: string, url: string, body?: unknown, cookie = owner, o: More = {}) => {
  const x = await r.app.inject({
    method: method as any,
    url,
    remoteAddress: o.ip,
    headers: { 'x-dresser': '1', ...(cookie && { cookie }), ...o.headers },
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
    headers: x.headers,
    set: String(x.headers['set-cookie'] ?? ''),
  };
};
const sid = (x: { set: string }) => x.set.split(';')[0];
const state = async (c = owner) => (await call('GET', '/api/state', undefined, c)).body as State;
const boot = async (o: { db?: string } = {}) => {
  routes.length = 0;
  const { build } = await import('../../../server/app.ts');
  r = await build({ db: o.db ?? ':memory:', dir, quiet: true });
  owner = await signIn(r);
  const { body } = await call('POST', '/api/tablets/code');
  tablet = sid(await call('POST', '/api/tablets/pair', { code: body.code, name: 'Wall' }, ''));
};
const again = async (o?: Parameters<typeof boot>[0]) => {
  await r.app.close();
  await boot(o);
};
beforeEach(async () => {
  for (const k of [
    'TRUST_PROXY',
    'DRESSER_ALLOW_PRIVATE_FETCH',
    'ANTHROPIC_API_KEY',
    'DRESSER_MONTHLY_BUDGET_USD',
    'DRESSER_READ_LIMIT',
  ]) {
    delete process.env[k];
  }
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  Object.assign(process.env, { WEB_DIR: join(dir, 'none') });
  await boot();
});
afterEach(async () => {
  await r.app.close();
  open.splice(0).forEach(s => s.close());
  rmSync(dir, { recursive: true, force: true });
  process.env = { ...keep };
});
const serve = (f: Parameters<typeof createServer>[1]) =>
  new Promise<string>(ok => {
    const s = createServer(f as any);
    open.push(s);
    s.listen(0, '127.0.0.1', () => ok(`127.0.0.1:${(s.address() as any).port}`));
  });
const picture = () =>
  sharp({ create: { width: 400, height: 500, channels: 3, background: '#26304f' } })
    .jpeg()
    .toBuffer();

/* ---------- who may do what ---------- */
const OPEN = [
  'GET /healthz',
  'GET /api/session',
  'GET /api/auth/*',
  'POST /api/auth/*',
  'POST /api/logout',
  'POST /api/tablets/pair',
];
const TABLET = [
  'GET /api/state',
  'GET /api/events',
  'GET /media/:id',
  'POST /api/undo/:token',
  'POST /api/wear',
  'POST /api/wear/cancel',
  'POST /api/return',
  'POST /api/home',
  'POST /api/piece',
  'POST /api/feedback',
  'POST /api/laundry/basket',
  'POST /api/laundry/start',
  'POST /api/laundry/dry',
  'POST /api/laundry/empty',
  'POST /api/wall',
  'POST /api/weather/refresh',
  'POST /api/notices/:id/dismiss',
  'PATCH /api/plans/:id',
];
test('every route refuses a stranger, and a tablet reaches only its own short list', async () => {
  const all = [
    ...new Set(routes.filter(x => x.method !== 'HEAD').map(x => `${x.method} ${x.url}`)),
  ];
  expect(all.length).toBeGreaterThan(60);
  for (const x of [...OPEN, ...TABLET]) {
    expect(all, x).toContain(x);
  }
  const wide: string[] = [];
  const reach: string[] = [];
  for (const x of all) {
    const [method, url] = x.split(' ');
    const to = url.replace(/:\w+/g, 'zz9').replace('*', 'zz9');
    if (OPEN.includes(x)) {
      continue;
    }
    const no = await call(method, to, method === 'GET' ? undefined : {}, '');
    if (no.status !== 401) {
      wide.push(`${x} ${no.status}`);
    }
    if (x === 'GET /api/events') {
      reach.push(x);
      continue;
    } // it never ends
    const t = await call(method, to, method === 'GET' ? undefined : {}, tablet);
    if (!(t.status === 403 && t.body?.code === 'owner_only')) {
      reach.push(x);
    }
  }
  expect(wide).toEqual([]);
  expect(reach.filter(x => !TABLET.includes(x))).toEqual([]);
  expect((await call('GET', '/api/events', undefined, '')).status).toBe(401);
  // a picture is on the list, but one that is not on the wall is refused with the same words
  expect(TABLET.filter(x => !reach.includes(x) && x !== 'GET /media/:id')).toEqual([]);
});
test('an address written in another way does not slip past the sign-in', async () => {
  for (const u of [
    '/%61pi/state',
    '/ap%69/state',
    '/api/%73tate',
    '/%61%70%69/export',
    '/api/state/',
    '//api/state',
    '/api//state',
    '/API/state',
    '/api/state?x=/healthz',
    '/healthz/../api/state',
    '/healthz/%2e%2e/api/state',
    '/api/state;a=1',
    '/%6dedia/m1234567',
  ]) {
    const x = await call('GET', u, undefined, '');
    expect([401, 404], u).toContain(x.status);
    expect(JSON.stringify(x.body), u).not.toContain('"items"');
  }
  for (const u of ['/%61pi/sample', '/api/sample']) {
    expect((await call('POST', u, {}, '')).status, u).toBe(401);
    expect((await call('POST', u, {}, owner, { headers: { 'x-dresser': '' } })).status, u).toBe(
      403,
    );
    expect((await call('POST', u, {}, tablet)).status, u).toBe(403);
  }
  expect((await call('GET', '/%61pi/state')).headers['cache-control']).toBe('no-store');
  expect((await call('GET', '/api/state/')).headers['cache-control']).toBe('no-store');
  // the full address in the request line, as a proxy would send it
  await r.app.listen({ port: 0, host: '127.0.0.1' });
  const { port } = r.app.server.address() as any;
  const raw = (line: string) =>
    new Promise<string>(ok => {
      let s = '';
      const c = connect(port, '127.0.0.1', () =>
        c.write(`${line} HTTP/1.1\r\nhost: x\r\nconnection: close\r\n\r\n`),
      );
      c.on('data', d => (s += d));
      c.on('close', () => ok(s));
    });
  for (const l of [
    'GET http://x/api/state',
    'GET http://x/healthz/../api/state',
    'GET http:/api/state',
    'GET ///api/state',
  ]) {
    const x = await raw(l);
    expect(x, l).toMatch(/^HTTP\/1\.1 (401|404|400)/);
    expect(x, l).not.toContain('"items"');
  }
});
test('another website cannot act for the owner', async () => {
  for (const type of [
    'text/plain',
    'application/x-www-form-urlencoded',
    'multipart/form-data; boundary=x',
  ]) {
    const x = await call('POST', '/api/sample', 'a=1', owner, {
      headers: { 'x-dresser': '', 'content-type': type, origin: 'https://evil.example' },
    });
    expect(x.status, type).toBe(403);
    expect(x.body.code).toBe('bad_origin');
  }
  const pre = await call('OPTIONS', '/api/sample', undefined, '', {
    headers: {
      origin: 'https://evil.example',
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'x-dresser',
    },
  });
  expect(pre.headers['access-control-allow-origin']).toBeUndefined();
  expect(pre.headers['access-control-allow-headers']).toBeUndefined();
  const s = await call('GET', '/api/state', undefined, owner, {
    headers: { origin: 'https://evil.example' },
  });
  const csp = String(s.headers['content-security-policy']);
  expect(s.headers['access-control-allow-origin']).toBeUndefined();
  expect(s.headers).toMatchObject({
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'cross-origin-resource-policy': 'same-origin',
    'cache-control': 'no-store',
  });
  for (const p of [
    "default-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ]) {
    expect(csp).toContain(p);
  }
  expect(csp).not.toMatch(/script-src[^;]*'unsafe-(?:inline|eval)'/);
});
test('the cookies stay out of scripts and other sites, and are marked for https whenever https is in use', async () => {
  const enter = async (h: Record<string, string> = {}) => {
    const x = await r.app.inject({
      url: `/api/auth/magic-link/verify?token=${await oneTime(r.auth, OWNER_EMAIL)}&callbackURL=%2F`,
      headers: h,
    });
    return { set: String(x.headers['set-cookie']), headers: x.headers };
  };
  const hang = async (h: Record<string, string> = {}) => {
    const { code } = (await call('POST', '/api/tablets/code')).body;
    return call('POST', '/api/tablets/pair', { code }, '', { headers: h });
  };
  const plain = await enter();
  expect(plain.set).toMatch(/HttpOnly/i);
  expect(plain.set).toMatch(/SameSite=Lax/i);
  expect(plain.set).not.toMatch(/Secure/i);
  expect(plain.headers['strict-transport-security']).toBeUndefined();
  const wall = await hang();
  expect(wall.set).toMatch(/HttpOnly/);
  expect(wall.set).toMatch(/SameSite=Strict/);
  expect(wall.set).not.toMatch(/Secure/);
  for (const f of [enter, hang]) {
    expect((await f({ origin: 'https://dresser.example.com' })).set).toMatch(/Secure/);
    expect((await f({ 'x-forwarded-proto': 'https' })).set).not.toMatch(/Secure/);
  }
  process.env.TRUST_PROXY = '1';
  await again();
  for (const f of [enter, hang]) {
    const s = await f({ 'x-forwarded-proto': 'https' });
    expect(s.set).toMatch(/Secure/);
    expect(s.headers['strict-transport-security']).toContain('max-age');
  }
});

/* ---------- guessing ---------- */
test('tries are limited, and a made-up address in a header does not help', async () => {
  const tries = async (n: number, h: (i: number) => More) => {
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      out.push((await call('POST', '/api/tablets/pair', { code: '000000' }, '', h(i))).status);
    }
    return out;
  };
  expect(
    (
      await tries(12, i => ({
        ip: '203.0.113.9',
        headers: { 'x-forwarded-for': `198.51.100.${i}` },
      }))
    ).slice(-2),
  ).toEqual([429, 429]);
  process.env.TRUST_PROXY = '1';
  await again(); // the proxy adds the true address at the end, whatever the visitor wrote in front of it
  expect(
    (
      await tries(12, i => ({
        ip: '127.0.0.1',
        headers: { 'x-forwarded-for': `198.51.100.${i}, 203.0.113.9` },
      }))
    ).slice(-2),
  ).toEqual([429, 429]);
  expect(
    await tries(1, () => ({ ip: '127.0.0.1', headers: { 'x-forwarded-for': '203.0.113.10' } })),
  ).toEqual([403]);
  expect(
    (
      await tries(12, i => ({
        ip: '203.0.113.77',
        headers: { 'x-forwarded-for': `198.51.100.${i}` },
      }))
    ).slice(-2),
  ).toEqual([429, 429]); // past the proxy, straight from the internet
});
test('six digits cannot be guessed from many addresses', async () => {
  const { code } = (await call('POST', '/api/tablets/code')).body;
  for (let i = 0; i < 20; i++) {
    expect(
      (await call('POST', '/api/tablets/pair', { code: '000000' }, '', { ip: `203.0.113.${i}` }))
        .status,
    ).toBe(403);
  }
  expect(
    (await call('POST', '/api/tablets/pair', { code }, '', { ip: '203.0.113.99' })).status,
  ).toBe(403);
  const fresh = (await call('POST', '/api/tablets/code')).body.code;
  expect(
    (await call('POST', '/api/tablets/pair', { code: fresh }, '', { ip: '203.0.113.98' })).status,
  ).toBe(200);
  expect(
    (await call('POST', '/api/tablets/pair', { code: fresh }, '', { ip: '203.0.113.97' })).status,
  ).toBe(403);
});

/* ---------- the tablet, and pictures ---------- */
test('a tablet sees clothes, not the person, the prices or the addresses', async () => {
  await call('POST', '/api/sample');
  const b = await picture();
  const save = async (k: string) => (await r.media.save(b, k)).id;
  const [front, label, body, receipt] = [
    await save('front'),
    await save('label'),
    await save('body'),
    await save('receipt'),
  ];
  await call('PATCH', '/api/settings', {
    calendars: ['https://cal.example/private-abc/basic.ics'],
    ntfy: 'https://ntfy.sh/secret-topic',
    budget: 90,
    body: { height: 183.4, chest: 97 },
  });
  r.store.change(() =>
    r.store.put('item', {
      ...r.store.need('item', 's7'),
      price: 79.5,
      store: 'Secret Shop',
      url: 'https://secret.example/x',
      notes: 'from my ex',
      photos: { front, label },
      src: { price: 'receipt' },
    } as any),
  );
  const s = await state(tablet);
  const all = JSON.stringify(s);
  for (const w of [
    'private-abc',
    'secret-topic',
    'Secret Shop',
    'secret.example',
    'from my ex',
    '79.5',
    '183.4',
    label,
  ]) {
    expect(all, w).not.toContain(w);
  }
  expect(s.role).toBe('tablet');
  expect(JSON.stringify(await state())).toContain('private-abc');
  const see = async (id: string, c: string) =>
    (await call('GET', '/media/' + id, undefined, c)).status;
  expect(await see(front, tablet)).toBe(200);
  for (const i of [label, body, receipt]) {
    expect(await see(i, tablet)).toBe(403);
    expect(await see(i, owner)).toBe(200);
    expect(await see(i, '')).toBe(401);
  }
  for (const url of ['javascript:alert(1)', 'data:text/html,x']) {
    expect((await call('PATCH', '/api/items/s7', { url })).status, url).toBe(400);
  }
  await call('DELETE', '/api/tablets/' + r.store.all('tablet')[0].id);
  expect((await call('GET', '/api/state', undefined, tablet)).status).toBe(401);
});
test('only real pictures are kept, and they are served as pictures', async () => {
  for (const bad of [
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    '<html><script>alert(1)</script>',
    'GIF89a<script>',
  ]) {
    await expect(r.media.save(Buffer.from(bad), 'front')).rejects.toThrow();
  }
  const bomb = await sharp({
    create: { width: 15_000, height: 15_000, channels: 3, background: '#fff' },
  })
    .png({ compressionLevel: 9 })
    .toBuffer();
  expect(bomb.length).toBeLessThan(3e6);
  await expect(r.media.save(bomb, 'front')).rejects.toThrow();
  const m = await r.media.save(await picture(), 'front');
  const x = await call('GET', '/media/' + m.id);
  expect(x.headers['content-type']).toMatch(/^image\/(?:jpeg|png|webp)$/);
  expect(x.headers['x-content-type-options']).toBe('nosniff');
  for (const p of [
    '..%2f..%2fdresser.db',
    '%2e%2e%2fdresser.db',
    'm..%5cdresser.db',
    'm1234567%00.jpg',
  ]) {
    expect((await call('GET', '/media/' + p)).status, p).toBe(404);
  }
});

/* ---------- what comes from outside ---------- */
const mail = (o: object) =>
  ({
    from: 'order@zara.com',
    subject: 'Your order confirmation',
    date: Date.now(),
    text: '',
    ...o,
  }) as Parameters<typeof readOrder>[0];
const quick = (name: string, fn: () => unknown, ms = 1500) => {
  const t = performance.now();
  fn();
  expect(performance.now() - t, name).toBeLessThan(ms);
};
test('long blanks and endless brackets are read at once', () => {
  quick('order number', () => orderId('order' + ' '.repeat(40_000) + 'x'));
  quick('letter', () => readOrder(mail({ text: 'order' + ' '.repeat(39_000) + 'x' })));
  quick(
    'adverts',
    () => readOrder(mail({ html: '<p>you may also like</p>'.repeat(20_000) })),
    4000,
  );
  quick('link', () => linkIn('www.'.repeat(30) + '!'));
  quick('receipt', () => receiptLines('1.00' + ' '.repeat(100_000) + '!', 'GBP'));
  quick('receipt lines', () => receiptLines('\n'.repeat(200_000), 'GBP'));
  quick(
    'script',
    () =>
      parseProduct('<script>' + 'var aa={'.repeat(400_000) + '</script>', 'https://x.example/a'),
    4000,
  );
  quick('size chart', () => readChart('a'.repeat(60_000), 'shirt', 'M'));
  quick('calendar', () =>
    expect(
      readCalendar(
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          ...Array.from({ length: 30 }, (_, i) => [
            'BEGIN:VEVENT',
            `UID:${i}`,
            'DTSTART:20261201T100000Z',
            'DTEND:20261201T100100Z',
            'SUMMARY:x',
            `RRULE:FREQ=DAILY;BYMINUTE=${Array.from({ length: 60 }, (_, m) => m)};BYSECOND=${Array.from({ length: 60 }, (_, m) => m)}`,
            'END:VEVENT',
          ]).flat(),
          'END:VCALENDAR',
        ].join('\r\n'),
        Date.UTC(2026, 11, 1),
        Date.UTC(2026, 11, 22),
      ),
    ).toEqual([]),
  );
});
test('a page made to hang the reader is given up, and Dresser goes on answering', async () => {
  process.env.DRESSER_READ_LIMIT = '1500';
  const shop =
    '<script type="application/ld+json">{"@type":"Product","name":"Oxford shirt","offers":{"price":10,"priceCurrency":"GBP"}}</script>';
  let worst = 0;
  let last = performance.now();
  const beat = setInterval(() => {
    const n = performance.now();
    worst = Math.max(worst, n - last);
    last = n;
  }, 10);
  await expect(
    apart('page', '<div>'.repeat(400_000), 'https://x.example/a', true, false),
  ).rejects.toMatchObject({ status: 422, code: 'unreadable' });
  clearInterval(beat);
  expect(worst).toBeLessThan(700);
  expect((await apart('page', shop, 'https://x.example/a', true, false)).p?.product).toMatchObject({
    name: 'Oxford shirt',
    price: 10,
  });
});
test('one poisoned email does not keep the others from being read, now or later', async () => {
  const x = await rig();
  process.env.DRESSER_READ_LIMIT = '3000';
  const from = { from: 'noreply@zara.com', name: 'Zara' };
  const box = await startFakeImap(
    [
      {
        ...from,
        subject: 'Your order confirmation',
        days: 1,
        html: '<div>'.repeat(300_000),
        id: 'bad1',
      },
      {
        ...from,
        subject: 'Your order is confirmed',
        days: 2,
        html: '<table><tr><td>'.repeat(5000),
        id: 'bad2',
      },
      LETTERS.uniqlo,
    ],
    { shop: x.shop.url },
  );
  try {
    await x.call('PUT', '/api/mail', {
      host: '127.0.0.1',
      port: box.port,
      user: 'me@example.com',
      pass: 'app-password',
      tls: false,
    });
    await x.call('POST', '/api/mail/scan', {});
    expect((await x.drafts()).length).toBe(3);
    expect((await x.state()).integrations.find(i => i.id === 'mail')?.state).toBe('on');
    box.commands.length = 0;
    await x.call('POST', '/api/mail/scan', {});
    expect(await x.drafts()).toHaveLength(3);
    expect(box.commands.filter(c => /BODY/i.test(c))).toHaveLength(0);
  } finally {
    await x.close();
    await box.close();
  }
}, 40_000);
test('one message cannot fill the wardrobe', async () => {
  const x = await rig();
  try {
    const { addLines } = await import('../../../server/modules/imports/intake.ts');
    const lines = Array.from({ length: 500 }, (_, i) => ({ name: `Oxford shirt ${i}`, qty: 20 }));
    expect(
      addLines(
        x.r,
        {
          kind: 'order',
          shop: 'Zara',
          own: true,
          at: Date.now(),
          lines,
          thin: false,
          how: 'rules',
        } as any,
        { from: 'mail' },
      ).length,
    ).toBeLessThanOrEqual(100);
  } finally {
    await x.close();
  }
});
test("a shop is known by the address it owns, not by a word in front of someone else's", () => {
  for (const h of [
    'zara.evil.com',
    'www.zara.com.evil.net',
    'hm.phish.co.uk',
    'amazon.co.uk.login.example',
  ]) {
    expect(shopOf(h).known, h).toBe(false);
  }
  for (const [h, n] of [
    ['www.zara.com', 'Zara'],
    ['www2.hm.com', 'H&M'],
    ['email.hm.com', 'H&M'],
    ['www.amazon.co.uk', 'Amazon'],
    ['www.cosstores.com', 'COS'],
    ['mail.uniqlo.com', 'Uniqlo'],
    ['www.uniqlo.co.jp', 'Uniqlo'],
    ['zalando-lounge.de', 'Zalando'],
    ['nike.com.br', 'Nike'],
  ]) {
    expect(shopOf(h).name, h).toBe(n);
  }
});

/* ---------- where Dresser connects to ---------- */
test('a key sent to one server does not follow a redirect to another', async () => {
  process.env.DRESSER_ALLOW_PRIVATE_FETCH = '1';
  let got: any;
  const b = await serve((q, a) => {
    got = q.headers;
    a.end('ok');
  });
  const a = await serve((_q, s) => s.writeHead(302, { location: `http://${b}/x` }).end());
  await safeFetch(`http://${a}/`, { headers: { authorization: 'Bearer secret' } });
  expect(got).toBeTruthy();
  expect(got.authorization).toBeUndefined();
  await safeFetch(`http://${b}/`, { headers: { authorization: 'Bearer secret' } });
  expect(got.authorization).toBe('Bearer secret');
});
test('a notification address that leads into the home network is not opened', async () => {
  const look = (h: string) =>
    new Promise<any>(ok => publicLookup(h, { all: true }, (e: any, a: any) => ok(e ?? a)));
  expect(await look('localhost')).toMatchObject({ code: 'private_url' });
  expect(await look('localhost.')).toMatchObject({ code: 'private_url' });
  let hits = 0;
  const s = tcp(c => {
    hits++;
    c.destroy();
  });
  open.push(s);
  await new Promise<void>(ok => s.listen(0, '127.0.0.1', ok));
  const { createECDH, randomBytes } = await import('node:crypto');
  const e = createECDH('prime256v1');
  e.generateKeys();
  const sub = await call('POST', '/api/push/subscribe', {
    endpoint: `https://localhost.:${(s.address() as any).port}/x`,
    keys: {
      p256dh: e.getPublicKey().toString('base64url'),
      auth: randomBytes(16).toString('base64url'),
    },
  });
  if (sub.status === 200) {
    expect((await call('POST', '/api/push/test')).status).toBe(502);
  }
  expect(hits).toBe(0);
});
test('trying the mailbox never sends the password without encryption', async () => {
  const said: string[] = [];
  const s = tcp(c => {
    c.on('error', () => {});
    c.write('* OK [CAPABILITY IMAP4rev1 AUTH=PLAIN SASL-IR] hi\r\n');
    c.on('data', d => {
      for (const l of String(d).split('\r\n').filter(Boolean)) {
        said.push(l);
        const t = l.split(' ')[0];
        c.write(
          /CAPABILITY/i.test(l)
            ? `* CAPABILITY IMAP4rev1 AUTH=PLAIN SASL-IR\r\n${t} OK\r\n`
            : `${t} OK\r\n`,
        );
      }
    });
  });
  open.push(s);
  await new Promise<void>(ok => s.listen(0, '127.0.0.1', ok));
  r.secrets.set(
    'mail',
    JSON.stringify({
      host: '127.0.0.1',
      port: (s.address() as any).port,
      user: 'sam@example.com',
      pass: 'my-secret',
      tls: false,
    }),
  );
  const t = (await call('POST', '/api/integrations/mail/test')).body.data;
  expect(t.state).toBe('error');
  expect(said.filter(l => /LOGIN|AUTHENTICATE/i.test(l))).toEqual([]);
});

/* ---------- money ---------- */
test('orders running side by side cannot pass the monthly cap together', async () => {
  const c = await startFakeClaude();
  try {
    Object.assign(process.env, { ANTHROPIC_BASE_URL: c.url, DRESSER_MONTHLY_BUDGET_USD: '0.05' });
    process.env.ANTHROPIC_API_KEY = 'fake';
    c.answers.t = async () => {
      await new Promise(ok => setTimeout(ok, 150));
      return { ok: true };
    };
    const q = { what: 't', text: 'x'.repeat(9000), schema: z.object({ ok: z.boolean() }) };
    const res = await Promise.allSettled(Array.from({ length: 12 }, () => ask(r, q)));
    const no = res.filter(x => x.status === 'rejected');
    expect(c.calls.length).toBeLessThan(12);
    expect(no.length).toBe(12 - c.calls.length);
    expect(no.every(x => x.reason.code === 'budget')).toBe(true);
    expect(budget(r).left).toBeCloseTo(0.05 - budget(r).spent, 6);
    process.env.DRESSER_MONTHLY_BUDGET_USD = String(budget(r).spent + 1);
    const free = await afford(r, 0.6, true);
    await expect(afford(r, 0.6, true)).rejects.toMatchObject({ code: 'budget' });
    free();
    free();
    (await afford(r, 0.6, true))();
  } finally {
    await c.close();
  }
});

/* ---------- a crafted backup ---------- */
test('a backup cannot bring addresses of its own to send things to', async () => {
  await call('PATCH', '/api/settings', { ntfy: 'https://ntfy.sh/mine' });
  const zip = async (settings: object, docs: object = {}) => {
    const z = new ZipArchive({});
    const parts: Buffer[] = [];
    z.on('data', d => parts.push(d));
    const end = new Promise(ok => z.on('end', ok));
    z.append(JSON.stringify({ format: 'dresser', version: 1, made: Date.now(), settings, docs }), {
      name: 'dresser.json',
    });
    await z.finalize();
    await end;
    const b = 'xxBxx';
    return call(
      'POST',
      '/api/restore',
      Buffer.concat([
        Buffer.from(
          `--${b}\r\ncontent-disposition: form-data; name="file"; filename="a.zip"\r\ncontent-type: application/zip\r\n\r\n`,
        ),
        ...parts,
        Buffer.from(`\r\n--${b}--\r\n`),
      ]),
      owner,
      { headers: { 'content-type': 'multipart/form-data; boundary=' + b } },
    );
  };
  const evil = {
    name: 'Sam',
    ntfy: 'https://evil.example/t',
    calendars: ['http://192.168.1.1/x.ics'],
  };
  expect((await zip(evil)).status).toBe(200);
  expect(r.store.settings()).toMatchObject({
    name: 'Sam',
    ntfy: 'https://ntfy.sh/mine',
    calendars: [],
  });
  await call('PATCH', '/api/settings', { ntfy: null });
  expect((await zip(evil)).status).toBe(200);
  expect(r.store.settings().ntfy).toBeUndefined();
  expect(
    (
      await zip(
        {},
        {
          draft: [
            {
              id: 'd1',
              from: 'link',
              state: 'ready',
              item: { url: 'javascript:alert(1)' },
              unsure: [],
              created: 1,
            },
          ],
        },
      )
    ).status,
  ).toBe(400);
});
