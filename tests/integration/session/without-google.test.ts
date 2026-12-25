// Servers that do not use Google: a name and a password, or no sign-in at all.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { OWNER } from '../../../server/core/user.ts';
import { startGoogle } from '../../fakes/google.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { Browser, GOOGLE_ENV } from '../../fixtures/google-browser.ts';
import { type Household, startHousehold } from '../../fixtures/household.ts';
import { type Client, cookieIn, type Reply, type RequestOptions } from '../../fixtures/requests.ts';
import { OWNER_EMAIL } from '../../fixtures/session.ts';

const PASSWORD = 'long enough';
const ANN = { name: 'Ann', password: PASSWORD };
const BEN = { name: 'Ben', password: 'bens password' };

let household: Household;
const start = async (env: Record<string, string | undefined>) => {
  withEnv({ OWNER_EMAIL: undefined, ALLOWED_EMAILS: undefined, SIGN_IN: undefined, ...env });
  household = await startHousehold();
};
const restartWith = async (env: Record<string, string | undefined>) => {
  withEnv(env);
  await household.restart();
};
afterEach(() => household.close());

const clientOf = (reply: Reply): Client => {
  expect(reply.status, reply.text).toBe(200);
  return household.client(reply.cookies.map(cookieIn).join('; '));
};
const session = async (options?: RequestOptions) =>
  (await household.stranger.get('/api/session', options)).body;
const setUp = async () => clientOf(await household.stranger.post('/api/setup', ANN));
const signIn = (person: { name: string; password: string }, options?: RequestOptions) =>
  household.stranger.post('/api/sign-in', person, options);
const itemNames = async (person: Client) => (await person.state()).items.map(item => item.name);

describe('how a server decides who gets in', () => {
  it.each([
    [{}, 'password'],
    [{ OWNER_EMAIL }, undefined],
    [{ ALLOWED_EMAILS: 'ben@example.com' }, undefined],
    [{ OWNER_EMAIL, SIGN_IN: 'google' }, undefined],
    [{ OWNER_EMAIL: '', ALLOWED_EMAILS: '' }, 'password'],
    [{ OWNER_EMAIL, SIGN_IN: 'None' }, 'none'],
  ])('%j', async (env, way) => {
    await start(env);
    await restartWith(env);

    expect((await session()).way).toBe(way);
  });

  it('does not start with a word it does not know', async () => {
    withEnv({ SIGN_IN: 'nobody' });

    await expect(startHousehold()).rejects.toThrow('SIGN_IN is "nobody"');
  });

  it('has none of the other ways on a server with Google', async () => {
    await start({ OWNER_EMAIL });
    const ann = await household.enterOwner();

    for (const url of ['/api/setup', '/api/sign-in', '/api/password', `/api/profiles/${OWNER}`]) {
      expect((await household.stranger.post(url, ANN)).status, url).toBe(401);
      expect((await ann.post(url, ANN)).status, url).toBe(404);
    }
    expect(await session()).toEqual({ role: null, google: false, owner: true });
  });
});

describe('a name and a password', () => {
  let ann: Client;
  beforeEach(async () => {
    await start({});
    ann = await setUp();
  });

  it('belongs to the first person who opens it, and to nobody after that', async () => {
    const again = await household.stranger.post('/api/setup', BEN);

    expect(again.body.code).toBe('set_up');
    expect(await session()).toMatchObject({ role: null, isNew: false, hasPassword: true });
    const { who, me, settings } = await ann.state();
    expect(who).toBe(OWNER);
    expect(me).toEqual({ name: 'Ann', email: '', admin: true, way: 'password' });
    expect(settings.name).toBe('Ann');
  });

  it('lets in with the right password only, however the name is written', async () => {
    const wrong = await signIn({ ...ANN, password: 'something else' });
    const unknown = await signIn(BEN);
    const right = clientOf(await signIn({ ...ANN, name: '  ANN ' }));

    expect([wrong.status, unknown.status]).toEqual([403, 403]);
    expect(wrong.body).toEqual(unknown.body);
    expect((await right.state()).who).toBe(OWNER);
  });

  it('counts the tries', async () => {
    const ip = '192.168.1.9';
    const tries = [];
    for (let count = 0; count < 11; count++) {
      tries.push((await signIn({ ...ANN, password: 'guess' + count }, { ip })).status);
    }

    expect(tries.slice(0, 10)).toEqual(Array(10).fill(403));
    expect(tries[10]).toBe(429);
  });

  it('counts the wrong passwords for one account from many addresses', async () => {
    const guess = (count: number) =>
      signIn({ ...ANN, password: 'guess' + count }, { ip: `203.0.113.${count}` });
    for (let count = 1; count <= 20; count++) {
      expect((await guess(count)).status).toBe(403);
    }
    await ann.post('/api/people', BEN);

    expect((await guess(21)).status).toBe(429);
    expect((await signIn(ANN, { ip: '203.0.113.99' })).status, 'not even the right one').toBe(429);
    expect((await ann.get('/api/state')).status, 'who is in stays in').toBe(200);
    clientOf(await signIn(BEN));
  });

  it('cannot be got around through the addresses of Better Auth', async () => {
    const body = { email: 'x@example.com', provider: 'google', ...ANN };
    for (const path of ['sign-in/email', 'sign-up/email', 'sign-in/social', 'sign-in/magic-link']) {
      expect((await household.stranger.post(`/api/auth/${path}`, body)).status, path).toBe(404);
    }
    expect((await ann.post('/api/auth/change-password', {})).status).toBe(404);
  });

  it('can still connect Gmail, which lets nobody in through Google', async () => {
    await household.close();
    const google = startGoogle([{ sub: '1', email: OWNER_EMAIL, name: 'Ann' }]);
    await start({ ...GOOGLE_ENV, ALLOWED_EMAILS: undefined });
    const browser = new Browser(household.server, google);
    expect((await browser.open('POST', '/api/setup', ANN)).status).toBe(200);

    const back = await browser.connect('mail', OWNER_EMAIL);

    expect(back.sentTo).not.toContain('error');
    const { data } = (await browser.open('GET', '/api/secrets')).body;
    expect(data.google).toMatchObject({ ready: true, mail: true });
    const { me } = await browser.state();
    expect(me).toEqual({ name: 'Ann', email: '', admin: true, way: 'password' });
    const stranger = new Browser(household.server, google);
    expect((await stranger.pressSignIn()).status).toBe(404);
    google.close();
  });

  it('refuses a short password', async () => {
    const short = await ann.post('/api/people', { ...BEN, password: 'short' });

    expect(short.status).toBe(400);
    expect(short.body.error).toContain('8 characters');
  });

  it('gives everybody the owner adds a wardrobe of their own', async () => {
    await ann.post('/api/items', { type: 'tee', name: 'Mine' });
    await ann.post('/api/people', BEN);
    const ben = clientOf(await signIn(BEN));

    expect(await itemNames(ben)).toEqual([]);
    expect((await ben.state()).settings.name).toBe('Ben');
    expect((await ann.post('/api/people', { ...BEN, name: 'ben' })).body.code).toBe('name_taken');
    expect((await ann.get('/api/people')).body.data.map((one: any) => one.name)).toEqual([
      'Ann',
      'Ben',
    ]);
  });

  it('leaves the people to the owner', async () => {
    await ann.post('/api/people', BEN);
    const ben = clientOf(await signIn(BEN));

    const answers = await Promise.all([
      ben.get('/api/people'),
      ben.post('/api/people', { ...BEN, name: 'Eve' }),
      ben.post(`/api/people/${OWNER}/password`, { password: 'mine from now' }),
      ben.delete(`/api/people/${OWNER}`),
      household.stranger.get('/api/people'),
    ]);

    expect(answers.map(answer => answer.status)).toEqual([403, 403, 403, 403, 401]);
    clientOf(await signIn(ANN));
  });

  it('ends the other sign-ins when a password changes', async () => {
    const elsewhere = clientOf(await signIn(ANN));
    const next = 'another password';

    const wrong = await ann.post('/api/password', { current: 'no', password: next });
    const here = clientOf(await ann.post('/api/password', { current: PASSWORD, password: next }));

    expect(wrong.status).toBe(403);
    expect((await elsewhere.get('/api/state')).status).toBe(401);
    expect((await here.get('/api/state')).status).toBe(200);
    expect((await signIn(ANN)).status).toBe(403);
    clientOf(await signIn({ ...ANN, password: next }));
  });

  it('shuts out who is removed, and keeps their wardrobe for when they are added again', async () => {
    const { id } = (await ann.post('/api/people', BEN)).body.data;
    const ben = clientOf(await signIn(BEN));
    await ben.post('/api/items', { type: 'tee', name: 'Ben tee' });
    const tablet = await household.pairTablet(ben);

    expect((await ann.delete(`/api/people/${id}`)).status).toBe(200);

    expect((await ben.get('/api/state')).status).toBe(401);
    expect((await tablet.get('/api/state')).status).toBe(401);
    expect((await signIn(BEN)).status).toBe(403);
    await household.restart();
    expect((await signIn(BEN)).status).toBe(403);
    await ann.post('/api/people', { ...BEN, password: 'a second one' });
    const back = clientOf(await signIn({ ...BEN, password: 'a second one' }));
    expect(await itemNames(back)).toEqual(['Ben tee']);
  });

  it('keeps the owner', async () => {
    expect((await ann.delete(`/api/people/${OWNER}`)).status).toBe(400);
    expect((await ann.state()).who).toBe(OWNER);
  });
});

describe('no sign-in', () => {
  const enter = async (id = OWNER) =>
    clientOf(await household.stranger.post(`/api/profiles/${id}`));
  beforeEach(() => start({ SIGN_IN: 'none' }));

  it('lets everybody at home choose who they are', async () => {
    const me = await enter();
    const { id } = (await me.post('/api/people', { name: 'Ben' })).body.data;
    const ben = await enter(id);
    await ben.post('/api/items', { type: 'tee', name: 'Ben tee' });

    expect((await session()).profiles).toEqual([
      { id: OWNER, name: 'Me' },
      { id, name: 'Ben' },
    ]);
    expect(await itemNames(me)).toEqual([]);
    expect(await itemNames(ben)).toEqual(['Ben tee']);
  });

  it('does not let in somebody who was removed', async () => {
    const me = await enter();
    const { id } = (await me.post('/api/people', { name: 'Ben' })).body.data;
    await me.delete(`/api/people/${id}`);

    expect((await household.stranger.post(`/api/profiles/${id}`)).status).toBe(404);
    expect((await session()).profiles).toHaveLength(1);
  });

  it.each(['non', 'no', '0', 'off', 'false', 'passwort'])(
    'is never what a wrong word means: %s',
    async word => {
      withEnv({ SIGN_IN: word });

      await expect(household.restart()).rejects.toThrow('It can be');

      await restartWith({ SIGN_IN: 'none' });
    },
  );

  it.each<[string, RequestOptions]>([
    ['from a public address', { ip: '93.184.216.34' }],
    ['through a tunnel', { headers: { 'cf-connecting-ip': '93.184.216.34' } }],
    ['through a proxy', { headers: { 'x-forwarded-for': '93.184.216.34, 10.0.0.2' } }],
    ['through a proxy with IPv6', { headers: { forwarded: 'for="[2606:2800::1]:4711"' } }],
    ['under the name of another website', { headers: { host: 'evil.example.com' } }],
  ])('refuses who comes %s, also with a cookie from home', async (_how, options) => {
    const me = await enter();

    const answers = [
      await me.get('/api/state', options),
      await household.stranger.post(`/api/profiles/${OWNER}`, undefined, options),
    ];

    expect(answers.map(answer => answer.body.code)).toEqual(['not_at_home', 'not_at_home']);
    const seen = (await me.get('/api/session', options)).body;
    expect(seen).toMatchObject({ role: null, refused: expect.stringContaining('no sign-in') });
    expect(seen.profiles).toBeUndefined();
  });

  it.each(['192.168.1.5:8080', 'nas', 'nas.local:8080', '[fd00::5]:8080', 'a.tail1.ts.net'])(
    'opens under %s',
    async host => {
      const answer = await household.stranger.post(`/api/profiles/${OWNER}`, undefined, {
        ip: '192.168.1.20',
        headers: { host },
      });

      expect(answer.status).toBe(200);
    },
  );

  it('opens under the name in DRESSER_URL', async () => {
    withEnv({ DRESSER_URL: 'https://wardrobe.example.com' });

    const seen = await session({ headers: { host: 'wardrobe.example.com' } });

    expect(seen.refused).toBeUndefined();
  });
});

describe('changing the way', () => {
  it('ends what was opened without a sign-in once there is one', async () => {
    await start({ SIGN_IN: 'none' });
    const me = clientOf(await household.stranger.post(`/api/profiles/${OWNER}`));
    const tablet = await household.pairTablet(me);
    const { key } = (await me.post('/api/share-key')).body.data;

    await restartWith({ SIGN_IN: 'password' });

    expect((await me.get('/api/state')).status).toBe(401);
    expect((await tablet.get('/api/state')).status).toBe(401);
    expect((await household.stranger.post(`/api/share/${key}`, { text: 'x' })).status).toBe(401);
    expect(await session()).toMatchObject({ isNew: false, hasPassword: false });
    expect((await household.stranger.post('/api/setup', ANN)).body.code).toBe('set_up');
  });

  it('never offers the wardrobe of a server with Google to whoever comes first', async () => {
    await start({ OWNER_EMAIL });
    const ann = await household.enterOwner();
    await ann.post('/api/items', { type: 'tee', name: 'Mine' });

    await restartWith({ OWNER_EMAIL: undefined });

    expect(await session()).toMatchObject({ role: null, isNew: false, hasPassword: false });
    expect((await household.stranger.post('/api/setup', BEN)).body.code).toBe('set_up');
    await household.server.people.local.changePassword(OWNER, PASSWORD);
    const back = clientOf(await signIn({ name: OWNER_EMAIL, password: PASSWORD }));
    expect(await itemNames(back)).toEqual(['Mine']);
  });

  it('leaves a server with Google as it was when it updates without a new setting', async () => {
    await start({ OWNER_EMAIL });
    const ben = await household.letIn('ben@example.com');
    const eve = await household.letIn('eve@example.com');
    const ann = await household.enterOwner();
    const { db } = household.server.store;
    const kept = () => db.$client.prepare('select user_id, key from user_values').all();
    expect(JSON.stringify(kept())).not.toContain('sign-in');

    await restartWith({ ALLOWED_EMAILS: 'ben@example.com' });

    expect((await ann.get('/api/state')).status).toBe(200);
    expect((await ben.get('/api/state')).status).toBe(200);
    expect((await eve.get('/api/state')).status).toBe(401);
    await expect(household.enter('eve@example.com')).rejects.toThrow();
  });

  it('hands the wardrobe to the address of the owner with Google', async () => {
    await start({});
    const ann = await setUp();
    await ann.post('/api/items', { type: 'tee', name: 'Mine' });
    await ann.post('/api/people', BEN);
    const ben = clientOf(await signIn(BEN));

    await restartWith({ OWNER_EMAIL });

    expect((await ann.get('/api/state')).status).toBe(401);
    expect((await ben.get('/api/state')).status).toBe(401);
    expect(await itemNames(await household.enterOwner())).toEqual(['Mine']);
  });
});
