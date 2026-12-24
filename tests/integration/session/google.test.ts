// Signing in with Google and letting Dresser read order emails, from the button to the clothes. Google is a stand-in; everything on our side is the real thing.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import * as schema from '../../../server/core/schema.ts';
import { as, OWNER, pretend } from '../../../server/core/user.ts';
import type { State } from '../../../shared/types.ts';
import { type Account, startGoogle } from '../../fakes/google.ts';
import { startFakeShop } from '../../fakes/shop.ts';
import { OWNER_EMAIL } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let g: ReturnType<typeof startGoogle>;
let shop: Awaited<ReturnType<typeof startFakeShop>>;
const keep = { ...process.env };
const letter = (id: string, subject: string, body: string, from = 'noreply@uniqlo.eu') =>
  [
    'From: Uniqlo <' + from + '>',
    'To: ann@example.com',
    'Subject: ' + subject,
    'Date: ' + new Date(Date.now() - 3 * 864e5).toUTCString(),
    `Message-ID: <${id}@uniqlo.eu>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    body,
  ].join('\r\n');
const order = (id: string, name: string) =>
  letter(
    id,
    'Your order confirmation',
    `Thank you for your order\r\nOrder number: ${id}\r\n\r\n${name}\r\nColour: Navy\r\nSize: M\r\nQuantity: 1\r\n£39.90\r\n\r\nTotal £39.90\r\n`,
  );
const ACCOUNTS: Account[] = [
  {
    sub: '100',
    email: OWNER_EMAIL,
    name: 'Ann Example',
    mail: [
      {
        id: 'g1',
        from: 'noreply@uniqlo.eu',
        subject: 'Your order confirmation',
        days: 3,
        raw: order('1001', 'Merino Crew Neck Jumper'),
      },
      {
        id: 'g2',
        from: 'friend@example.org',
        subject: 'Your order confirmation',
        days: 2,
        raw: 'secret',
      },
      { id: 'g3', from: 'news@uniqlo.eu', subject: 'New season', days: 1, raw: 'x' },
    ],
  },
  { sub: '200', email: 'ben@example.com', name: 'Ben' },
  { sub: '300', email: 'eve@example.com', name: 'Eve' },
  {
    sub: '400',
    email: 'ann.shopping@example.com',
    name: 'Ann',
    mail: [
      {
        id: 'h1',
        from: 'noreply@uniqlo.eu',
        subject: 'Your order confirmation',
        days: 5,
        raw: order('2002', 'Oxford Shirt'),
      },
    ],
  },
  { sub: '500', email: 'zoe@example.com', name: 'Zoe', verified: false },
  { sub: '600', email: 'no.such.person.0@gmail.com', name: 'Kim Lee' },
  { sub: '700', email: 'nosuchperson0@example.com', name: 'Kay' },
];
class Browser {
  jar = new Map<string, string>();
  async go(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    url: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) {
    const x = await r.app.inject({
      method,
      url,
      headers: {
        host: 'dresser.test:8080',
        origin: 'http://dresser.test:8080',
        'x-dresser': '1',
        ...(this.jar.size && { cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join('; ') }),
        ...headers,
      },
      ...(body !== undefined && { payload: body as any }),
    });
    for (const c of [x.headers['set-cookie']].flat()) {
      if (c) {
        const [k, v] = c.split(';')[0].split(/=(.*)/s);
        if (/max-age=0/i.test(c) || !v) {
          this.jar.delete(k);
        } else {
          this.jar.set(k, v);
        }
      }
    }
    let j: any = null;
    try {
      j = x.json();
    } catch {
      /* not JSON */
    }
    return {
      status: x.statusCode,
      body: j,
      to: String(x.headers.location ?? ''),
      set: [x.headers['set-cookie']].flat().filter(Boolean) as string[],
    };
  }
  async signIn(email: string) {
    const x = await this.go('POST', '/api/auth/sign-in/social', {
      provider: 'google',
      callbackURL: '/',
      errorCallbackURL: '/',
    });
    expect(x.status, JSON.stringify(x.body)).toBe(200);
    const a = g.allow(x.body.url, email);
    return { asked: a.asked, origin: a.origin, ...(await this.go('GET', a.back)) };
  }
  async connect(part: 'mail' | 'calendar', email: string, o = {}) {
    const x = await this.go('POST', '/api/google/' + part);
    expect(x.status, JSON.stringify(x.body)).toBe(200);
    const a = g.allow(x.body.data.url, email, o);
    return { asked: a.asked, ...(await this.go('GET', a.back)) };
  }
  state = async () => (await this.go('GET', '/api/state')).body as State;
  me = async () => (await this.state()).me;
}
beforeEach(async () => {
  pretend();
  shop = await startFakeShop();
  g = startGoogle(ACCOUNTS);
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  Object.assign(process.env, {
    GOOGLE_CLIENT_ID: 'client.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: 'the-secret',
    DRESSER_ALLOW_PRIVATE_FETCH: 'only',
    MODELS_DIR: join(dir, 'none'),
    ALLOWED_EMAILS: '',
    OPEN_METEO_BASE_URL: 'http://127.0.0.1:9',
    GEOCODE_BASE_URL: 'http://127.0.0.1:9',
  });
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  const { imports } = await import('../../../server/modules/imports/imports.routes.ts');
  const { system } = await import('../../../server/modules/system/system.routes.ts');
  const { planner } = await import('../../../server/modules/planning/planning.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core, imports, system, planner] });
  r.jobs.start();
});
afterEach(async () => {
  await r.app.close();
  g.close();
  await shop.close();
  rmSync(dir, { recursive: true, force: true });
  process.env = { ...keep };
});

test('one button, Google, and the owner is in their own wardrobe', async () => {
  const b = new Browser();
  expect((await b.go('GET', '/api/session')).body).toEqual({
    role: null,
    google: true,
    owner: true,
  });
  expect((await b.go('GET', '/api/state')).status).toBe(401);
  const x = await b.signIn(OWNER_EMAIL);
  expect(x.status).toBe(302);
  expect(x.to).toBe('/');
  // only who they are is asked for, and Google sends them back to where they came from
  expect(x.asked.get('scope')!.split(' ').sort()).toEqual(['email', 'openid', 'profile']);
  expect(x.origin).toBe('http://dresser.test:8080');
  expect(x.asked.get('redirect_uri')).toBe('http://dresser.test:8080/api/auth/callback/google');
  expect(await b.me()).toEqual({ name: 'Ann Example', email: OWNER_EMAIL, admin: true });
  expect((await b.state()).who).toBe(OWNER);
  const c = x.set.find(c => c.startsWith('dresser.session_token='))!;
  expect(c).toMatch(/HttpOnly/i);
  expect(c).toMatch(/SameSite=Lax/i);
  expect(c).not.toMatch(/Secure/i);
  await b.go('POST', '/api/logout');
  expect((await b.go('GET', '/api/state')).status).toBe(401);
});
test('an address that is not on the list is sent back, whatever Google says about it', async () => {
  const eve = new Browser();
  const x = await eve.signIn('eve@example.com');
  expect(x.to).toContain('error=not_allowed');
  expect(eve.jar.has('dresser.session_token')).toBe(false);
  expect((await eve.go('GET', '/api/state')).status).toBe(401);
  expect(r.people.all()).toHaveLength(1);
  const ann = new Browser();
  await ann.signIn(OWNER_EMAIL);
  process.env.ALLOWED_EMAILS = 'ben@example.com, zoe@example.com';
  const ben = new Browser();
  expect((await ben.signIn('ben@example.com')).to).toBe('/');
  expect(await ben.me()).toMatchObject({ name: 'Ben', admin: false });
  expect((await ben.state()).settings.name).toBe('Ben');
  process.env.ALLOWED_EMAILS = 'zoe@example.com';
  expect((await ben.go('GET', '/api/state')).status).toBe(401);
  expect((await ben.signIn('ben@example.com')).to).toContain('error=not_allowed');
});
test('a Gmail address with its dots in other places is the same person, other addresses are not', async () => {
  const ann = new Browser();
  await ann.signIn(OWNER_EMAIL);
  process.env.ALLOWED_EMAILS = 'NoSuchPerson0@googlemail.com';
  const kim = new Browser();
  expect((await kim.signIn('no.such.person.0@gmail.com')).to).toBe('/');
  expect(await kim.me()).toMatchObject({ name: 'Kim Lee', email: 'nosuchperson0@googlemail.com' });
  expect((await new Browser().signIn('nosuchperson0@example.com')).to).toContain(
    'error=not_allowed',
  );
  process.env.ALLOWED_EMAILS = '';
  expect((await kim.go('GET', '/api/state')).status).toBe(401);
  expect((await new Browser().signIn('no.such.person.0@gmail.com')).to).toContain(
    'error=not_allowed',
  );
});
test('the way back from Google cannot be used by somebody else, or twice', async () => {
  const a = new Browser();
  const x = await a.go('POST', '/api/auth/sign-in/social', {
    provider: 'google',
    callbackURL: '/',
    errorCallbackURL: '/',
  });
  const back = g.allow(x.body.url, OWNER_EMAIL).back;
  const eve = new Browser();
  await eve.go('GET', back);
  expect(eve.jar.has('dresser.session_token')).toBe(false);
  const b = new Browser();
  const y = await b.go('POST', '/api/auth/sign-in/social', {
    provider: 'google',
    callbackURL: '/',
    errorCallbackURL: '/',
  });
  const again = g.allow(y.body.url, OWNER_EMAIL).back;
  await b.go('GET', again);
  expect(b.jar.has('dresser.session_token')).toBe(true);
  const c = new Browser();
  c.jar = new Map([...b.jar].filter(([k]) => k !== 'dresser.session_token'));
  await c.go('GET', again);
  expect(c.jar.has('dresser.session_token')).toBe(false);
  for (const url of ['https://evil.example/x', '//evil.example', 'javascript:alert(1)']) {
    expect(
      (
        await new Browser().go(
          'POST',
          '/api/auth/sign-in/social',
          { provider: 'google', callbackURL: url },
          { cookie: 'x=1' },
        )
      ).status,
      url,
    ).toBe(403);
  }
  expect(
    (
      await new Browser().go(
        'POST',
        '/api/auth/sign-in/social',
        { provider: 'google', callbackURL: '/' },
        { origin: 'https://evil.example', cookie: 'x=1' },
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await new Browser().go(
        'POST',
        '/api/auth/sign-in/social',
        { provider: 'google' },
        { 'x-dresser': '' },
      )
    ).status,
  ).toBe(403);
});
test('behind https the cookie is only sent over https, and Google comes back over https', async () => {
  const b = new Browser();
  const x = await b.go(
    'POST',
    '/api/auth/sign-in/social',
    { provider: 'google', callbackURL: '/', errorCallbackURL: '/' },
    { origin: 'https://dresser.test:8080' },
  );
  expect(new URL(x.body.url).searchParams.get('redirect_uri')).toBe(
    'https://dresser.test:8080/api/auth/callback/google',
  );
  expect(x.set.every(c => /; Secure/.test(c))).toBe(true);
});
test('Connect Gmail: one press, and the orders are there', async () => {
  const b = new Browser();
  await b.signIn(OWNER_EMAIL);
  expect((await b.go('POST', '/api/mail/scan', {})).status).toBe(409);
  const x = await b.connect('mail', OWNER_EMAIL);
  expect(x.to).toMatch(/#you-settings$/);
  expect(x.asked.get('scope')).toContain('https://www.googleapis.com/auth/gmail.readonly');
  expect(x.asked.get('access_type')).toBe('offline');
  await r.jobs.idle();
  const s = await b.state();
  expect(s.integrations.find(i => i.id === 'mail')?.state).toBe('on');
  expect(s.drafts.map(d => d.item.name)).toEqual(['Merino Crew Neck Jumper']);
  expect(as(OWNER, () => r.store.kv('mail:address'))).toBe(OWNER_EMAIL);
  // only messages of the shops on the list were opened
  expect(g.calls.filter(c => /messages\//.test(c)).join()).not.toMatch(/g2/);
  expect(g.calls.filter(c => c === 'gmail /messages/g3')).toHaveLength(
    1,
  ); /* its subject, not the message */
  // nothing of the tokens is readable in the database
  const [a] = r.store.db.select().from(schema.accounts).all();
  expect(JSON.stringify([a.accessToken, a.refreshToken])).not.toMatch(/ya29|refresh-/);
  expect(a.refreshToken).toBeTruthy();
  // a later sign-in on another device does not take the permission away, and a token that ran out is renewed
  const c = new Browser();
  await c.signIn(OWNER_EMAIL);
  g.expire();
  g.calls.length = 0;
  await c.go('POST', '/api/mail/scan', {});
  await r.jobs.idle();
  expect(g.calls).toContain('token refresh_token');
  expect((await c.state()).integrations.find(i => i.id === 'mail')?.state).toBe('on');
  expect((await c.state()).drafts).toHaveLength(1);
});
test('the shop emails may go to another Gmail address, which does not become a way in', async () => {
  const b = new Browser();
  await b.signIn(OWNER_EMAIL);
  await b.connect('mail', 'ann.shopping@example.com');
  await r.jobs.idle();
  const s = await b.state();
  expect(s.drafts.map(d => d.item.name)).toEqual(['Oxford Shirt']);
  expect(s.me!.email).toBe(OWNER_EMAIL);
  const c = new Browser();
  expect((await c.signIn('ann.shopping@example.com')).to).toContain('error=not_allowed');
  expect(c.jar.has('dresser.session_token')).toBe(false);
});
test('saying no to the mailbox, taking it back later, and what Dresser says then', async () => {
  const b = new Browser();
  const mail = async () => (await b.state()).integrations.find(i => i.id === 'mail');
  await b.signIn(OWNER_EMAIL);
  await b.connect('mail', OWNER_EMAIL, { withoutMail: true });
  await r.jobs.idle();
  expect((await mail())?.state ?? 'off').toBe('off');
  await b.connect('mail', OWNER_EMAIL);
  await r.jobs.idle();
  expect((await mail())!.state).toBe('on');
  g.state.revoked = true;
  g.expire();
  await b.go('POST', '/api/mail/scan', {});
  await r.jobs.idle();
  expect(await mail()).toMatchObject({
    state: 'error',
    detail: expect.stringContaining('Connect Gmail again'),
  });
  g.state.revoked = false;
  await b.connect('mail', OWNER_EMAIL);
  await r.jobs.idle();
  expect((await mail())!.state).toBe('on');
  g.state.off = true;
  await b.go('POST', '/api/mail/scan', {});
  await r.jobs.idle();
  expect((await mail())!.detail).toContain('Gmail API is switched off');
  g.state.off = false;
  await b.go('DELETE', '/api/google/mail');
  expect(g.calls).toContain('revoke');
  expect((await mail())!.state).toBe('off');
  expect((await b.go('POST', '/api/mail/scan', {})).status).toBe(409);
  expect((await b.go('GET', '/api/state')).status, 'still signed in').toBe(200);
  expect((await new Browser().signIn(OWNER_EMAIL)).to).toBe('/');
});
test('Google Calendar beside Gmail: each on its own, repeats and refusals understood', async () => {
  const day = (n: number, h: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    d.setHours(h, 0, 0, 0);
    return d;
  };
  const at = (n: number, h: number) => ({ dateTime: day(n, h).toISOString() });
  const date = (n: number) => ({ date: day(n, 12).toLocaleDateString('sv') });
  ACCOUNTS[0].events = [
    {
      id: 'a',
      summary: 'Dinner at Kiln',
      location: 'Kiln, Brewer St',
      start: at(2, 19),
      end: at(2, 21),
    },
    {
      id: 'b',
      summary: 'Dinner that is off',
      status: 'cancelled',
      start: at(3, 19),
      end: at(3, 21),
    },
    {
      id: 'c',
      summary: 'Dinner I said no to',
      start: at(4, 19),
      end: at(4, 21),
      attendees: [{ self: true, responseStatus: 'declined' }],
    },
    { id: 'd', summary: 'Office', eventType: 'workingLocation', start: date(1), end: date(2) },
    {
      id: 'r_1',
      recurringEventId: 'r',
      originalStartTime: at(1, 18),
      summary: 'Gym',
      start: at(1, 18),
      end: at(1, 19),
    },
    {
      id: 'r_2',
      recurringEventId: 'r',
      originalStartTime: at(8, 18),
      summary: 'Gym',
      start: at(8, 20),
      end: at(8, 21),
    },
  ];
  const b = new Browser();
  await b.signIn(OWNER_EMAIL);
  const x = await b.connect('calendar', OWNER_EMAIL);
  expect(x.asked.get('scope')).toContain('calendar.events.readonly');
  expect(x.asked.get('scope'), 'only what was pressed').not.toContain('gmail');
  expect(x.asked.get('include_granted_scopes')).toBe('false');
  await r.jobs.idle();
  const plans = async () =>
    (await b.state()).plans.sort((a, b) => a.at - b.at).map(p => [p.title, p.occ, p.source]);
  expect(await plans()).toEqual([
    ['Gym', 'sporty', 'calendar'],
    ['Dinner at Kiln', 'smartcasual', 'calendar'],
    ['Gym', 'sporty', 'calendar'],
  ]);
  expect(g.calls.some(c => c.startsWith('gmail'))).toBe(false);
  // Gmail on top asks for both, or the calendar would stop working
  const y = await b.connect('mail', OWNER_EMAIL);
  expect(y.asked.get('scope')).toMatch(/calendar\.events\.readonly/);
  expect(y.asked.get('scope')).toContain('gmail.readonly');
  await r.jobs.idle();
  expect((await b.state()).drafts).toHaveLength(1);
  expect((await b.go('GET', '/api/secrets')).body.data.google).toMatchObject({
    ready: true,
    mail: true,
    calendar: true,
    user: OWNER_EMAIL,
  });
  // giving one back leaves the other
  g.calls.length = 0;
  await b.go('DELETE', '/api/google/calendar');
  await r.jobs.idle();
  expect(await plans()).toEqual([]);
  expect(g.calls).not.toContain('revoke');
  expect((await b.go('POST', '/api/mail/scan', {})).status).toBe(200);
  await r.jobs.idle();
  const z = await b.connect('mail', OWNER_EMAIL);
  expect(z.asked.get('scope'), 'what was given back does not return').not.toContain('calendar');
  await b.go('DELETE', '/api/google/mail');
  expect(g.calls).toContain('revoke');
  delete ACCOUNTS[0].events;
});
