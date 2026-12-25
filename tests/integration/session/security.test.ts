// What someone without a login, a paired tablet and another website must not be able to do.
import { type AddressInfo, connect } from 'node:net';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { oneTime } from '../../../server/modules/session/auth.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { aPhoto } from '../../fixtures/photo.ts';
import {
  type Client,
  clientWith,
  cookieIn,
  type Reply,
  type RequestOptions,
} from '../../fixtures/requests.ts';
import { routes } from '../../fixtures/routes.ts';
import { OWNER_EMAIL } from '../../fixtures/session.ts';

vi.mock('fastify', async load =>
  (await import('../../fixtures/routes.ts')).recordRoutes(await load()),
);

let dresser: TestDresser;
let owner: Client;
let tablet: Client;
let stranger: Client;

beforeEach(async () => {
  withEnv({
    TRUST_PROXY: undefined,
    DRESSER_ALLOW_PRIVATE_FETCH: undefined,
    ANTHROPIC_API_KEY: undefined,
    DRESSER_MONTHLY_BUDGET_USD: undefined,
    DRESSER_READ_LIMIT: undefined,
    WEB_DIR: '/nonexistent/web',
  });
  await start();
});
afterEach(() => dresser.close());

async function start() {
  dresser = await startDresser({ modules: 'all' });
  const server = () => dresser.server;
  owner = clientWith(dresser.cookie, server);
  stranger = clientWith('', server);
  const paired = await tryCode(await newCode());
  tablet = clientWith(cookieIn(paired.cookies[0]), server);
}
async function restartBehindProxy() {
  await dresser.close();
  withEnv({ TRUST_PROXY: '1' });
  await start();
}

const newCode = async (): Promise<string> => (await owner.post('/api/tablets/code')).body.code;
const tryCode = (code: string, from?: RequestOptions) =>
  stranger.post('/api/tablets/pair', { code }, from);

/* ---------- who may do what ---------- */
const OPEN_TO_ALL = [
  'GET /healthz',
  'GET /api/session',
  'GET /api/shortcut/Komoda.shortcut',
  'GET /api/auth/*',
  'POST /api/auth/*',
  'POST /api/logout',
  'POST /api/tablets/pair',
];
/** The key in the address says whose it is, so a cookie neither helps nor is needed. */
const BY_KEY = ['POST /api/share/:key'];
const FOR_TABLETS = [
  'GET /api/state',
  'GET /api/events',
  'GET /media/:id',
  'GET /media/:id/tile',
  'POST /api/undo/:token',
  'POST /api/undo/change/:key',
  'POST /api/wear',
  'POST /api/wear/cancel',
  'POST /api/return',
  'POST /api/home',
  'POST /api/piece',
  'POST /api/feedback',
  'POST /api/skip',
  'POST /api/laundry/basket',
  'POST /api/laundry/start',
  'POST /api/laundry/dry',
  'POST /api/laundry/empty',
  'POST /api/wall',
  'POST /api/weather/refresh',
  'POST /api/notices/:id/dismiss',
  'PATCH /api/plans/:id',
];

describe('every route', () => {
  const closedRoutes = () => [...routes].filter(route => !OPEN_TO_ALL.includes(route));
  const callRoute = (client: Client, route: string) => {
    const [method, url] = route.split(' ');
    const address = url.replace(/:\w+/g, 'zz9').replace('*', 'zz9');
    return client.request(method, address, method === 'GET' ? undefined : {});
  };

  it('is known here, so that the lists above are about routes that exist', () => {
    expect(routes.size).toBeGreaterThan(60);
    for (const route of [...OPEN_TO_ALL, ...BY_KEY, ...FOR_TABLETS]) {
      expect([...routes], route).toContain(route);
    }
  });

  it('refuses a stranger, apart from the few that are open', async () => {
    const letIn: string[] = [];
    for (const route of closedRoutes()) {
      const { status } = await callRoute(stranger, route);
      if (status !== 401) {
        letIn.push(`${route} ${status}`);
      }
    }

    expect(letIn).toEqual([]);
  });

  it('refuses a tablet, apart from its own short list', async () => {
    const reached: string[] = [];
    // the stream of events never ends
    for (const route of closedRoutes().filter(one => one !== 'GET /api/events')) {
      const { status, body } = await callRoute(tablet, route);
      const isRefused = BY_KEY.includes(route)
        ? status === 401
        : status === 403 && body?.code === 'owner_only';
      if (!isRefused) {
        reached.push(route);
      }
    }

    expect(reached.filter(route => !FOR_TABLETS.includes(route))).toEqual([]);
    // a picture is on the list, but one that is not on the wall is refused with the same words
    const notTried = ['GET /api/events', 'GET /media/:id', 'GET /media/:id/tile'];
    const missing = FOR_TABLETS.filter(
      route => !reached.includes(route) && !notTried.includes(route),
    );
    expect(missing).toEqual([]);
  });
});

describe('an address written in another way', () => {
  it.each([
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
  ])('does not slip past the sign-in: %s', async url => {
    const { status, text } = await stranger.get(url);

    expect([401, 404]).toContain(status);
    expect(text).not.toContain('"items"');
  });

  it.each(['/%61pi/sample', '/api/sample'])('does not open writing: %s', async url => {
    const withoutAppHeader = { headers: { 'x-dresser': '' } };

    expect((await stranger.post(url, {})).status).toBe(401);
    expect((await owner.post(url, {}, withoutAppHeader)).status).toBe(403);
    expect((await tablet.post(url, {})).status).toBe(403);
  });

  it.each(['/%61pi/state', '/api/state/'])('is not kept by a cache either: %s', async url => {
    expect((await owner.get(url)).headers['cache-control']).toBe('no-store');
  });

  // the full address in the request line, as a proxy would send it
  it.each([
    'GET http://x/api/state',
    'GET http://x/healthz/../api/state',
    'GET http:/api/state',
    'GET ///api/state',
  ])('does not help in the request line: %s', async line => {
    const answer = await sendRequestLine(line);

    expect(answer).toMatch(/^HTTP\/1\.1 (401|404|400)/);
    expect(answer).not.toContain('"items"');
  });

  async function sendRequestLine(line: string) {
    const { app } = dresser.server;
    await app.listen({ port: 0, host: '127.0.0.1' });
    const { port } = app.server.address() as AddressInfo;
    return new Promise<string>(done => {
      let answer = '';
      const socket = connect(port, '127.0.0.1', () =>
        socket.write(`${line} HTTP/1.1\r\nhost: x\r\nconnection: close\r\n\r\n`),
      );
      socket.on('data', data => {
        answer += data;
      });
      socket.on('close', () => done(answer));
    });
  }
});

describe('another website', () => {
  const EVIL = 'https://evil.example';

  it.each(['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x'])(
    'cannot send a form for the owner: %s',
    async type => {
      const answer = await owner.post('/api/sample', 'a=1', {
        headers: { 'x-dresser': '', 'content-type': type, origin: EVIL },
      });

      expect(answer.status).toBe(403);
      expect(answer.body.code).toBe('bad_origin');
    },
  );

  it('gets no permission to send the header of the app', async () => {
    const { headers } = await stranger.request('OPTIONS', '/api/sample', undefined, {
      headers: {
        origin: EVIL,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'x-dresser',
      },
    });

    expect(headers['access-control-allow-origin']).toBeUndefined();
    expect(headers['access-control-allow-headers']).toBeUndefined();
  });

  it('cannot read, frame or keep what the owner sees', async () => {
    const { headers } = await owner.get('/api/state', { headers: { origin: EVIL } });

    expect(headers['access-control-allow-origin']).toBeUndefined();
    expect(headers).toMatchObject({
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'cross-origin-resource-policy': 'same-origin',
      'cache-control': 'no-store',
    });
  });

  it('cannot bring scripts of its own', async () => {
    const { headers } = await owner.get('/api/state');

    const policy = String(headers['content-security-policy']);
    for (const rule of [
      "default-src 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
    ]) {
      expect(policy).toContain(rule);
    }
    expect(policy).not.toMatch(/script-src[^;]*'unsafe-(?:inline|eval)'/);
  });
});

/* ---------- cookies ---------- */
describe('the cookies', () => {
  const signIn = async (headers: Record<string, string> = {}) => {
    const token = await oneTime(dresser.server.auth, OWNER_EMAIL);
    const url = `/api/auth/magic-link/verify?token=${token}&callbackURL=%2F`;
    return stranger.get(url, { headers });
  };
  const pairTablet = async (headers: Record<string, string> = {}) =>
    tryCode(await newCode(), { headers });
  const cookieOf = (reply: Reply) => String(reply.headers['set-cookie']);

  it('of a person stays out of scripts and other sites', async () => {
    const answer = await signIn();

    expect(cookieOf(answer)).toMatch(/HttpOnly/i);
    expect(cookieOf(answer)).toMatch(/SameSite=Lax/i);
    expect(cookieOf(answer)).not.toMatch(/Secure/i);
    expect(answer.headers['strict-transport-security']).toBeUndefined();
  });

  it('of a tablet stays out of scripts and other sites', async () => {
    const answer = await pairTablet();

    expect(cookieOf(answer)).toMatch(/HttpOnly/);
    expect(cookieOf(answer)).toMatch(/SameSite=Strict/);
    expect(cookieOf(answer)).not.toMatch(/Secure/);
  });

  it.each([
    ['a person', signIn],
    ['a tablet', pairTablet],
  ])('of %s is marked for https whenever https is in use', async (_whose, enter) => {
    const fromHttpsPage = await enter({ origin: 'https://dresser.example.com' });
    const fromUnknownProxy = await enter({ 'x-forwarded-proto': 'https' });
    await restartBehindProxy();
    const fromTrustedProxy = await enter({ 'x-forwarded-proto': 'https' });

    expect(cookieOf(fromHttpsPage)).toMatch(/Secure/);
    expect(cookieOf(fromUnknownProxy)).not.toMatch(/Secure/);
    expect(cookieOf(fromTrustedProxy)).toMatch(/Secure/);
    expect(fromTrustedProxy.headers['strict-transport-security']).toContain('max-age');
  });
});

/* ---------- guessing ---------- */
describe('guessing the code of a tablet', () => {
  const WRONG = '000000';
  /** Gives the status of each try. */
  async function guess(times: number, from: (attempt: number) => RequestOptions) {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < times; attempt++) {
      statuses.push((await tryCode(WRONG, from(attempt))).status);
    }
    return statuses;
  }

  it('is limited, and a made-up address in a header does not help', async () => {
    const statuses = await guess(12, attempt => ({
      ip: '203.0.113.9',
      headers: { 'x-forwarded-for': `198.51.100.${attempt}` },
    }));

    expect(statuses.slice(-2)).toEqual([429, 429]);
  });

  it('is limited for each visitor behind a proxy, which adds the true address at the end', async () => {
    await restartBehindProxy();

    const statuses = await guess(12, attempt => ({
      ip: '127.0.0.1',
      headers: { 'x-forwarded-for': `198.51.100.${attempt}, 203.0.113.9` },
    }));
    const ofSomebodyElse = await guess(1, () => ({
      ip: '127.0.0.1',
      headers: { 'x-forwarded-for': '203.0.113.10' },
    }));

    expect(statuses.slice(-2)).toEqual([429, 429]);
    expect(ofSomebodyElse).toEqual([403]);
  });

  it('is limited past the proxy too, straight from the internet', async () => {
    await restartBehindProxy();

    const statuses = await guess(12, attempt => ({
      ip: '203.0.113.77',
      headers: { 'x-forwarded-for': `198.51.100.${attempt}` },
    }));

    expect(statuses.slice(-2)).toEqual([429, 429]);
  });

  it('from many addresses ends the code after twenty wrong ones', async () => {
    const code = await newCode();

    const statuses = await guess(20, attempt => ({ ip: `203.0.113.${attempt}` }));

    expect(statuses).toEqual(Array(20).fill(403));
    expect((await tryCode(code, { ip: '203.0.113.99' })).status).toBe(403);
  });

  it('does not help with a code that was used', async () => {
    const code = await newCode();

    expect((await tryCode(code, { ip: '203.0.113.98' })).status).toBe(200);
    expect((await tryCode(code, { ip: '203.0.113.97' })).status).toBe(403);
  });
});

/* ---------- the tablet, and pictures ---------- */
describe('a tablet', () => {
  let photos: Record<'front' | 'label' | 'body' | 'receipt', string>;

  beforeEach(async () => {
    const { store, media } = dresser.server;
    const photo = await aPhoto();
    const save = async (kind: string) => (await media.save(photo, kind)).id;
    photos = {
      front: await save('front'),
      label: await save('label'),
      body: await save('body'),
      receipt: await save('receipt'),
    };
    await owner.post('/api/sample');
    await owner.patch('/api/settings', {
      calendars: ['https://cal.example/private-abc/basic.ics'],
      ntfy: 'https://ntfy.sh/secret-topic',
      budget: 90,
      body: { height: 183.4, chest: 97 },
    });
    store.change(() =>
      store.put('item', {
        ...store.need('item', 's7'),
        price: 79.5,
        store: 'Secret Shop',
        url: 'https://secret.example/x',
        notes: 'from my ex',
        photos: { front: photos.front, label: photos.label },
        src: { price: 'receipt' },
      }),
    );
  });

  it('sees clothes, not the person, the prices or the addresses', async () => {
    const seen = await tablet.state();

    expect(seen.role).toBe('tablet');
    for (const secret of [
      'private-abc',
      'secret-topic',
      'Secret Shop',
      'secret.example',
      'from my ex',
      '79.5',
      '183.4',
      photos.label,
    ]) {
      expect(JSON.stringify(seen), secret).not.toContain(secret);
    }
    expect(JSON.stringify(await owner.state()), 'the owner does').toContain('private-abc');
  });

  it('gets the picture of a garment', async () => {
    expect((await tablet.get('/media/' + photos.front)).status).toBe(200);
  });

  it.each(['label', 'body', 'receipt'] as const)(
    'does not get a photo of a %s, which is for the owner only',
    async kind => {
      const url = '/media/' + photos[kind];

      expect((await tablet.get(url)).status).toBe(403);
      expect((await owner.get(url)).status).toBe(200);
      expect((await stranger.get(url)).status).toBe(401);
      expect((await tablet.get(`${url}/tile`)).status).toBe(403);
    },
  );

  it('is out when the owner removes it', async () => {
    const [paired] = dresser.server.store.all('tablet');

    await owner.delete('/api/tablets/' + paired.id);

    expect((await tablet.get('/api/state')).status).toBe(401);
  });
});

describe('the address of a garment', () => {
  it.each(['javascript:alert(1)', 'data:text/html,x'])('cannot be %s', async url => {
    await owner.post('/api/sample');

    expect((await owner.patch('/api/items/s7', { url })).status).toBe(400);
  });
});

describe('pictures', () => {
  const save = (data: Buffer) => dresser.server.media.save(data, 'front');

  it.each([
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    '<html><script>alert(1)</script>',
    'GIF89a<script>',
  ])('are only kept when they are real: %s', async text => {
    await expect(save(Buffer.from(text))).rejects.toThrow();
  });

  it('are not kept when a small file unfolds into a huge one', async () => {
    const bomb = await sharp({
      create: { width: 15_000, height: 15_000, channels: 3, background: '#fff' },
    })
      .png({ compressionLevel: 9 })
      .toBuffer();
    expect(bomb.length).toBeLessThan(3e6);

    await expect(save(bomb)).rejects.toThrow();
  });

  it('are served as pictures', async () => {
    const { id } = await save(await aPhoto());

    const { headers } = await owner.get('/media/' + id);

    expect(headers['content-type']).toMatch(/^image\/(?:jpeg|png|webp)$/);
    expect(headers['x-content-type-options']).toBe('nosniff');
  });

  it.each(['..%2f..%2fdresser.db', '%2e%2e%2fdresser.db', 'm..%5cdresser.db', 'm1234567%00.jpg'])(
    'do not lead to other files: %s',
    async path => {
      expect((await owner.get('/media/' + path)).status).toBe(404);
    },
  );
});
