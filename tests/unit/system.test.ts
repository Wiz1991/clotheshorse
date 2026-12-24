import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { createServer as tcp } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ZipArchive } from 'archiver';
import sharp from 'sharp';
import { afterEach, beforeEach, expect, test } from 'vitest';
import * as yauzl from 'yauzl';
import { budget, needBudget } from '../../server/ai/language.ts';
import type { Dresser } from '../../server/core/context.ts';
import { spend } from '../../server/core/schema.ts';
import { OWNER } from '../../server/core/user.ts';
import { csv, nightly } from '../../server/modules/system/backup.ts';
import type { State } from '../../shared/types.ts';
import { signIn } from '../fakes/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
const open: Server[] = [];
const dirs: string[] = [];
const ENVS = [
  'AI_PROVIDER',
  'IMAGE_PROVIDER',
  'IMAGE_MODEL',
  'IMAGE_BASE_URL',
  'IMAGE_API_KEY',
  'ANTHROPIC_BASE_URL',
  'OPENAI_BASE_URL',
  'OPENROUTER_BASE_URL',
  'OPENAI_API_KEY',
  'OPENROUTER_API_KEY',
  'AI_BASE_URL',
  'AI_API_KEY',
  'AI_MODEL',
  'FAL_BASE_URL',
  'GEMINI_BASE_URL',
  'FASHN_BASE_URL',
  'OPEN_METEO_BASE_URL',
  'DRESSER_MONTHLY_BUDGET_USD',
  'GEMINI_API_KEY',
  'ANTHROPIC_API_KEY',
  'FAL_KEY',
  'FASHN_API_KEY',
  'DRESSER_PASSWORD',
  'DRESSER_ALLOW_PRIVATE_FETCH',
];
const call = async (method: any, url: string, body?: unknown, c = cookie, headers: object = {}) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(c && { cookie: c }), ...headers },
    ...(body !== undefined && { payload: body as any }),
  });
  return {
    status: x.statusCode,
    body: x.headers['content-type']?.toString().includes('json') ? x.json() : x.rawPayload,
    headers: x.headers,
  };
};
const boot = async () => {
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  dirs.push(dir);
  cookie = '';
  const { build } = await import('../../server/app.ts');
  const { core } = await import('../../server/modules/wardrobe/wardrobe.routes.ts');
  const { system } = await import('../../server/modules/system/system.routes.ts');
  const { ai } = await import('../../server/ai/ai.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [ai, core, system] });
  cookie = await signIn(r);
};
const fake = (f: (url: string, h: Record<string, any>, body: string) => [number, unknown]) =>
  new Promise<string>(ok => {
    const s = createServer((q, a) => {
      let b = '';
      q.on('data', d => (b += d));
      q.on('end', () => {
        const [c, j] = f(q.url!, q.headers, b);
        a.writeHead(c, { 'content-type': 'application/json' }).end(JSON.stringify(j));
      });
    }).listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(s.address() as any).port}`));
    open.push(s);
  });
const state = async () => (await call('GET', '/api/state')).body as State;
beforeEach(async () => {
  for (const e of ENVS) {
    delete process.env[e];
  }
  await boot();
});
afterEach(async () => {
  await r.app.close();
  open.splice(0).forEach(s => s.close());
  for (const d of dirs.splice(0)) {
    rmSync(d, { recursive: true, force: true });
  }
});

const upload = (zip: Buffer) => {
  const b = 'xxBOUNDxx';
  const body = Buffer.concat([
    Buffer.from(
      `--${b}\r\ncontent-disposition: form-data; name="file"; filename="dresser.zip"\r\ncontent-type: application/zip\r\n\r\n`,
    ),
    zip,
    Buffer.from(`\r\n--${b}--\r\n`),
  ]);
  return call('POST', '/api/restore', body, cookie, {
    'content-type': 'multipart/form-data; boundary=' + b,
  });
};
const make = async (files: [string, string | Buffer, boolean?][]) => {
  const z = new ZipArchive({});
  const parts: Buffer[] = [];
  z.on('data', d => parts.push(d));
  const end = new Promise(ok => z.on('end', ok));
  for (const [name, d, store] of files) {
    z.append(d, { name, store } as any);
  }
  await z.finalize();
  await end;
  return Buffer.concat(parts);
};
const unpack = async (zip: Buffer) => {
  const z = await yauzl.fromBufferPromise(zip, { lazyEntries: true });
  const out: [string, Buffer][] = [];
  for await (const e of z.eachEntry()) {
    const p: Buffer[] = [];
    for await (const c of await z.openReadStreamPromise(e)) {
      p.push(c as Buffer);
    }
    out.push([e.fileName, Buffer.concat(p)]);
  }
  return new Map(out);
};
/** A wardrobe with a real picture, history, keys and private addresses. */
const furnish = async () => {
  await call('POST', '/api/sample');
  const img = await sharp({
    create: { width: 900, height: 1100, channels: 3, background: '#26304f' },
  })
    .jpeg()
    .toBuffer();
  const m = await r.media.save(img, 'front');
  await call('PATCH', '/api/items/s7', {
    photos: { front: m.id },
    notes: '=HYPERLINK("http://x")',
  });
  await call('POST', '/api/wear', { ids: ['s7', 's14'] });
  await call('POST', '/api/return', {});
  await call('PATCH', '/api/settings', {
    name: 'Sam',
    calendars: ['https://cal.example/private-abc/basic.ics'],
    ntfy: 'https://ntfy.sh/my-secret-topic',
  });
  r.secrets.set('mail', JSON.stringify({ user: 'sam', pass: 'gem-secret-value-1' }));
  r.store.firstTime('mail:order-1');
  r.store.spend('label', 0.04);
  return m;
};

test('keys for AI belong to the deployment: none go in, none come out, and those of earlier versions are dropped', async () => {
  for (const b of [{ anthropic: 'sk-ant-very-secret-123' }, { openai: null }]) {
    expect((await call('PUT', '/api/secrets', b)).status).toBe(404);
  }
  for (const u of ['/api/usage', '/api/images/models']) {
    expect((await call('GET', u)).status).toBe(404);
  }
  for (const i of ['claude', 'ai', 'images']) {
    expect((await call('POST', `/api/integrations/${i}/test`)).status).toBe(400);
  }
  process.env.OPENAI_API_KEY = 'sk-from-the-server';
  const out = JSON.stringify([(await call('GET', '/api/secrets')).body, await state()]);
  expect(out).not.toMatch(/sk-from|openai|anthropic|gemini|fashn/i);
  expect((await state()).can).toEqual({
    read: true,
    search: true,
    pictures: true,
    tryon: true,
    hear: true,
  });
  // what an old database holds
  r.store.change(() => {
    for (const k of ['anthropic', 'gemini']) {
      r.store.setKv('secret:' + k, 'x');
    }
    r.secrets.set('mail', '{"user":"sam"}');
    r.store.setKv('settings', {
      name: 'Sam',
      models: { read: 'claude-sonnet-5-6' },
      prices: { x: 1 },
    });
    r.store.put('integration', { id: 'claude' as 'mail', state: 'on' });
    r.store.put('integration', { id: 'mail', state: 'on' });
  });
  const { ai } = await import('../../server/ai/ai.routes.ts');
  const { default: fastify } = await import('fastify');
  await ai({ ...r, app: fastify() } as Dresser);
  expect(r.store.kv('secret:anthropic')).toBeNull();
  expect(r.store.kv('secret:gemini')).toBeNull();
  expect(r.store.kv('settings')).toEqual({ name: 'Sam' });
  expect(r.store.all('integration').map(i => i.id)).toEqual(['mail']);
  expect(r.secrets.json('mail')).toEqual({ user: 'sam' });
});
test('the question before a photo is sent names the service, and nothing else does', async () => {
  const where = async () => (await call('GET', '/api/ai/where')).body.data;
  expect(await where()).toEqual({});
  Object.assign(process.env, {
    ANTHROPIC_API_KEY: 'k',
    OPENAI_API_KEY: 'k',
    IMAGE_PROVIDER: 'openai',
  });
  expect(await where()).toEqual({ read: 'Anthropic', tryon: 'OpenAI' });
  Object.assign(process.env, {
    AI_PROVIDER: 'other',
    AI_BASE_URL: 'http://192.168.1.5:11434',
    AI_MODEL: 'llama-4',
  });
  expect((await where()).read).toBe('a server of its own');
  expect((await state()).can).toMatchObject({ read: true, search: false });
  process.env.AI_BASE_URL = 'https://models.example.com/v1';
  expect((await where()).read).toBe('models.example.com');
});
test('a setup that cannot work is said at the start, and that part stays off', async () => {
  const { report, abilities } = await import('../../server/ai/abilities.ts');
  const says = (env: Record<string, string>) => {
    for (const e of ENVS) {
      delete process.env[e];
    }
    Object.assign(process.env, env);
    const w: string[] = [];
    report({ info: () => {}, warn: (t: string) => w.push(t) });
    return w.join(' ');
  };
  expect(says({})).toBe('');
  expect(says({ AI_PROVIDER: 'openai', ANTHROPIC_API_KEY: 'k' })).toBe(
    'AI_PROVIDER is openai, but OPENAI_API_KEY is empty. That part stays off.',
  );
  expect(abilities()).toMatchObject({ read: false });
  expect(says({ AI_PROVIDER: 'chatty' })).toMatch(
    /"chatty", which is unknown\. Use one of: anthropic, openai/,
  );
  expect(says({ AI_PROVIDER: 'fal', FAL_KEY: 'k' })).toMatch(/cannot do this/);
  expect(says({ IMAGE_PROVIDER: 'other' })).toMatch(/IMAGE_BASE_URL is empty/);
  expect(says({ AI_BASE_URL: 'http://ollama:11434' })).toMatch(/AI_MODEL is empty/);
  expect(says({ AI_MODEL: 'gpt-6-luna', OPENAI_API_KEY: 'k' })).toMatch(/AI_MODEL is ignored/);
  expect(
    says({
      AI_PROVIDER: ' OpenAI ',
      AI_MODEL: 'gpt-6-luna',
      OPENAI_API_KEY: 'k',
      IMAGE_PROVIDER: 'openai',
    }),
  ).toBe('');
  expect(abilities()).toEqual({
    read: true,
    search: true,
    pictures: true,
    tryon: true,
    hear: true,
  });
});
test('weather, ntfy and mail are really tried', async () => {
  let posted = '';
  const f = await fake((u, _h, b) => {
    if (u.startsWith('/v1/forecast')) {
      return [200, { current: { temperature_2m: 7.4 } }];
    }
    posted = b;
    return [u === '/locked' ? 403 : 200, {}];
  });
  process.env.OPEN_METEO_BASE_URL = f;
  expect((await call('POST', '/api/integrations/weather/test')).body.data.state).toBe('off');
  await call('PATCH', '/api/settings', { place: { name: 'Leeds', lat: 53.8, lon: -1.55 } });
  expect((await call('POST', '/api/integrations/weather/test')).body.data.detail).toBe(
    '7° in Leeds now.',
  );
  await call('PATCH', '/api/settings', { ntfy: f + '/topic' });
  expect((await call('POST', '/api/integrations/ntfy/test')).body.data.state).toBe('on');
  expect(posted).toContain('wardrobe');
  await call('PATCH', '/api/settings', { ntfy: f + '/locked' });
  expect((await call('POST', '/api/integrations/ntfy/test')).body.data.detail).toContain('sign-in');
  // a mail server that refuses the password; without encryption it is only talked to in tests
  process.env.DRESSER_ALLOW_PRIVATE_FETCH = '1';
  const mail = tcp(s => {
    s.on('error', () => {});
    s.write('* OK [CAPABILITY IMAP4rev1 AUTH=PLAIN SASL-IR] hi\r\n');
    s.on('data', d => {
      for (const l of String(d).split('\r\n').filter(Boolean)) {
        const tag = l.split(' ')[0];
        s.write(
          /CAPABILITY/i.test(l)
            ? `* CAPABILITY IMAP4rev1 AUTH=PLAIN SASL-IR\r\n${tag} OK\r\n`
            : /LOGOUT/i.test(l)
              ? `* BYE\r\n${tag} OK\r\n`
              : `${tag} NO [AUTHENTICATIONFAILED] no\r\n`,
        );
      }
    });
  });
  await new Promise<void>(ok => mail.listen(0, '127.0.0.1', ok));
  open.push(mail as any);
  r.secrets.set(
    'mail',
    JSON.stringify({
      host: '127.0.0.1',
      port: (mail.address() as any).port,
      user: 'sam@example.com',
      pass: 'nope-nope',
      tls: false,
    }),
  );
  const t = (await call('POST', '/api/integrations/mail/test')).body.data;
  expect(t.state).toBe('error');
  expect(t.detail).toContain('did not accept');
  expect(JSON.stringify((await call('GET', '/api/secrets')).body)).not.toContain('nope-nope');
  expect((await call('POST', '/api/integrations/nothing/test')).status).toBe(400);
});
test('one limit for everybody stops paid calls, in words without money', async () => {
  r.store.spend('label', 0.5);
  r.store.spend('flatlay', 1);
  r.store.db
    .insert(spend)
    .values({ userId: OWNER, at: Date.now() - 40 * 864e5, what: 'mail', usd: 9 })
    .run();
  expect(budget(r).spent).toBeCloseTo(1.5);
  expect(() => needBudget(r)).not.toThrow();
  process.env.DRESSER_MONTHLY_BUDGET_USD = '1.5';
  expect(() => needBudget(r)).toThrow('Not available until the 1st.');
});
test('a backup holds everything but the secrets, and comes back whole on another server', async () => {
  const m = await furnish();
  r.store.change(() => r.store.setKv('skips', { 's6,s16': [1, 2] }));
  const before = await state();
  const x = await call('GET', '/api/export');
  expect(x.status).toBe(200);
  expect(x.headers['content-type']).toBe('application/zip');
  expect(x.headers['content-disposition']).toMatch(/dresser-\d{4}-\d\d-\d\d\.zip/);
  const zip = x.body as Buffer;
  const files = await unpack(zip);
  const json = files.get('dresser.json')!.toString();
  expect([...files.keys()].sort()).toEqual(
    ['README.txt', 'items.csv', `pictures/${m.id}.jpg`, 'dresser.json'].sort(),
  );
  for (const s of ['private-abc', 'secret-topic', 'gem-secret', 'secret:mail', 'password']) {
    expect(json).not.toContain(s);
  }
  const old = cookie;
  await r.app.close();
  await boot();
  expect(cookie).not.toBe(old);
  await call('PATCH', '/api/settings', { ntfy: 'https://ntfy.sh/kept-here' });
  await call('POST', '/api/items', { name: 'Only here', type: 'tee' });
  const back = await upload(zip);
  expect(back.body).toMatchObject({
    ok: true,
    data: { items: before.items.length, pictures: 1, logs: 1 },
  });
  const s = await state();
  const plain = (z: State) => Object.fromEntries(z.items.map(i => [i.id, i]));
  expect(plain(s)).toEqual(plain(before));
  expect(s.log).toEqual(before.log);
  expect(s.outfits.length).toBeGreaterThan(0);
  expect(s.outfits).toEqual(before.outfits);
  expect(s.skips).toEqual({ 's6,s16': [1, 2] });
  expect(s.settings).toMatchObject({
    name: 'Sam',
    ntfy: 'https://ntfy.sh/kept-here',
    calendars: [],
  });
  const pic = await call('GET', '/media/' + m.id);
  expect(pic.status).toBe(200);
  expect((pic.body as Buffer).equals(files.get(`pictures/${m.id}.jpg`)!)).toBe(true);
  expect(r.store.firstTime('mail:order-1')).toBe(false);
  expect(
    readdirSync(join(dir, 'backups')).filter(f => f.startsWith('before-restore-')),
  ).toHaveLength(1);
  expect(existsSync(join(dir, 'restore-tmp')) ? readdirSync(join(dir, 'restore-tmp')) : []).toEqual(
    [],
  );
});
test('a backup of version 0.1.1 comes back: one wash day, no outfits yet, and both machines', async () => {
  await furnish();
  const machine = {
    brand: 'Norda',
    model: 'T 1',
    spins: [],
    drawer: {},
    programmes: [
      {
        id: 'c',
        name: 'Cupboard Dry',
        use: 'dry',
        fabrics: ['cotton'],
        action: 'normal',
        temps: [],
        level: 'cupboard',
        kg: 7,
        minutes: 90,
        unsure: [],
        by: 'you',
      },
    ],
    notes: [],
    state: 'ready',
    at: 1,
  };
  const files = await unpack((await call('GET', '/api/export')).body as Buffer);
  const d = JSON.parse(files.get('dresser.json')!.toString());
  const [picName, pic] = [...files].find(f => f[0].startsWith('pictures/'))!;
  delete d.settings.washDays;
  d.settings.washDay = 6;
  delete d.docs.outfit;
  delete d.skips;
  d.dryer = machine;
  const all = d.docs.item.length;
  d.docs.item.push({ ...d.docs.item[0], id: 'sock1', type: 'socks', photos: {} });
  expect(
    (
      await upload(
        await make([
          ['dresser.json', JSON.stringify(d)],
          [picName, pic, true],
        ]),
      )
    ).status,
  ).toBe(200);
  const s = await state();
  expect(s.settings.washDays).toEqual([6]);
  expect(s.items, 'socks are not kept').toHaveLength(all);
  expect(s.outfits).toEqual([]);
  expect(s.dryer).toMatchObject({ model: 'T 1' });
  expect(s.settings.dries!.some(p => p.name === 'Cupboard Dry' && p.kg === 7)).toBe(true);
  expect(s.machine!.sample).toBe(true);
});
test('a bad zip is refused and changes nothing', async () => {
  await furnish();
  const zip = (await call('GET', '/api/export')).body as Buffer;
  const files = await unpack(zip);
  const json = files.get('dresser.json')!.toString();
  const [picName, pic] = [...files].find(f => f[0].startsWith('pictures/'))!;
  const before = JSON.stringify({ ...(await state()), now: 0 });
  const edit = (f: (d: any) => void) => {
    const d = JSON.parse(json);
    f(d);
    return JSON.stringify(d);
  };
  // same length name, so the bytes of a finished zip can be patched into a path that climbs out
  const climb = Buffer.from(
    (
      await make([
        ['dresser.json', json],
        ['pictures/xxxx.sh', 'boom'],
      ])
    )
      .toString('latin1')
      .replaceAll('pictures/xxxx.sh', '../../../../a.sh'),
    'latin1',
  );
  const torn = Buffer.from(zip);
  torn[zip.indexOf(pic) + 700] ^= 0xff;
  const cases: [string, Buffer, RegExp][] = [
    ['not a zip', Buffer.from('hello'), /not a zip/],
    ['cut short', zip.subarray(0, zip.length - 300), /not a zip|damaged/],
    ['path traversal', climb, /changed by something else|did not put there/],
    [
      'stranger files',
      await make([
        ['dresser.json', json],
        ['run.sh', 'x'],
      ]),
      /did not put there/,
    ],
    ['no data', await make([['items.csv', 'x']]), /not a Dresser backup/],
    [
      'zip bomb',
      await make([
        ['dresser.json', json],
        ['items.csv', Buffer.alloc(40 * 2 ** 20)],
      ]),
      /far too large/,
    ],
    [
      'picture bomb',
      await make([
        ['dresser.json', json],
        ['pictures/mabcdefgh.png', Buffer.alloc(20 * 2 ** 20)],
      ]),
      /far too large/,
    ],
    ['flipped byte', torn, /damaged/],
    ['not json', await make([['dresser.json', '{"format":']]), /cannot be read/],
    [
      'newer',
      await make([
        [
          'dresser.json',
          edit(d => {
            d.version = 2;
          }),
        ],
        [picName, pic, true],
      ]),
      /newer version/,
    ],
    [
      'script link',
      await make([
        [
          'dresser.json',
          edit(d => {
            d.docs.item[0].url = 'javascript:alert(1)';
          }),
        ],
        [picName, pic, true],
      ]),
      /clothes in this backup do not look right/,
    ],
    ['missing picture', await make([['dresser.json', json]]), /missing/],
    [
      'swapped picture',
      await make([
        [
          'dresser.json',
          edit(d => {
            d.media[0].bytes = 4;
          }),
        ],
        [picName, 'text', true],
      ]),
      /damaged/,
    ],
    [
      'unknown picture',
      await make([
        ['dresser.json', json],
        [picName, pic, true],
        ['pictures/mzzzzzzzz.jpg', pic, true],
      ]),
      /does not mention/,
    ],
  ];
  for (const [name, buf, say] of cases) {
    const x = await upload(buf);
    expect(x.status, name).toBe(400);
    expect(x.body.error, name).toMatch(say);
    expect(x.body.error, name).toMatch(/Nothing was changed/);
    await new Promise(f => setTimeout(f, 1));
    if (cases.findIndex(c => c[0] === name) === 7) {
      await r.app.close();
      break;
    }
  }
  // the route allows ten tries in five minutes, so the rest run on a fresh server
  await boot();
  await call('POST', '/api/sample');
  const count = r.store.all('item').length;
  for (const [name, buf, say] of cases.slice(8)) {
    const x = await upload(buf);
    expect(x.status, name).toBe(400);
    expect(x.body.error, name).toMatch(say);
    expect(r.store.all('item').length).toBe(count);
  }
  expect(existsSync(join(dir, 'backups')) && readdirSync(join(dir, 'backups')).length).toBeFalsy();
  expect(before).toContain('Sam');
});
test('seven nightly copies are kept', async () => {
  const day = (n: number) => new Date(2026, 5, n, 4).getTime();
  for (let n = 1; n <= 9; n++) {
    await nightly(r, day(n));
  }
  await nightly(r, day(9));
  const f = readdirSync(join(dir, 'backups')).sort();
  expect(f).toEqual([3, 4, 5, 6, 7, 8, 9].map(n => `dresser-2026-06-0${n}.db`));
  await nightly(r, new Date(2026, 5, 10, 1).getTime());
  expect(readdirSync(join(dir, 'backups'))).toHaveLength(7);
  writeFileSync(join(dir, 'backups', 'mine.txt'), 'x');
  await nightly(r, day(11));
  expect(existsSync(join(dir, 'backups', 'mine.txt'))).toBe(true);
  expect((await call('GET', '/api/system')).body.data.backups).toBeUndefined();
});
test('the spreadsheet cannot run a formula', () => {
  const c = csv([
    {
      name: '=1+1',
      type: 'tee',
      brand: 'A "B", C',
      comp: [],
      tags: [],
      notes: '-x',
      total: 3,
      status: 'ready',
    } as any,
  ]);
  expect(c).toContain("'=1+1");
  expect(c).toContain('"A ""B"", C"');
  expect(c).toContain("'-x");
});
test('only the owner can back up, restore or see keys', async () => {
  const { body } = await call('POST', '/api/tablets/code');
  const p = await call('POST', '/api/tablets/pair', { code: body.code }, '');
  const t = String(p.headers['set-cookie']).split(';')[0];
  for (const [m, u] of [
    ['GET', '/api/export'],
    ['GET', '/api/secrets'],
    ['POST', '/api/restore'],
    ['GET', '/api/system'],
    ['POST', '/api/integrations/mail/test'],
  ]) {
    expect((await call(m, u, undefined, t)).status, u).toBe(403);
    expect((await call(m, u, undefined, '')).status, u).toBe(401);
  }
});
