// Signing in with Google: who comes in, who does not, and what cannot be done with the way there and back.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { OWNER, pretend } from '../../../server/core/user.ts';
import { startGoogle } from '../../fakes/google.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { ADDRESS, Browser, GOOGLE_ENV } from '../../fixtures/google-browser.ts';
import { OWNER_EMAIL } from '../../fixtures/session.ts';

let dresser: TestDresser;
let google: ReturnType<typeof startGoogle>;

beforeEach(async () => {
  pretend();
  withEnv(GOOGLE_ENV);
  google = startGoogle([
    { sub: '100', email: OWNER_EMAIL, name: 'Ann Example' },
    { sub: '200', email: 'ben@example.com', name: 'Ben' },
    { sub: '300', email: 'eve@example.com', name: 'Eve' },
    { sub: '600', email: 'no.such.person.0@gmail.com', name: 'Kim Lee' },
    { sub: '700', email: 'nosuchperson0@example.com', name: 'Kay' },
  ]);
  dresser = await startDresser({ modules: ['imports', 'system', 'planner'], jobs: true });
});
afterEach(async () => {
  await dresser.close();
  google.close();
});

const aBrowser = () => new Browser(dresser.server, google);

describe('the owner signing in', () => {
  it('says before the sign-in that Google is there, and shows nothing else', async () => {
    const browser = aBrowser();

    const session = await browser.open('GET', '/api/session');
    const state = await browser.open('GET', '/api/state');

    expect(session.body).toEqual({ role: null, google: true, owner: true });
    expect(state.status).toBe(401);
  });

  it('takes one button and Google to be in their own wardrobe', async () => {
    const browser = aBrowser();

    const back = await browser.signIn(OWNER_EMAIL);

    expect(back.status).toBe(302);
    expect(back.sentTo).toBe('/');
    const { me, who } = await browser.state();
    expect(me).toEqual({ name: 'Ann Example', email: OWNER_EMAIL, admin: true });
    expect(who).toBe(OWNER);
  });

  it('asks Google only who they are, and to come back to where they were', async () => {
    const { asked, origin } = await aBrowser().signIn(OWNER_EMAIL);

    expect(asked.get('scope')!.split(' ').sort()).toEqual(['email', 'openid', 'profile']);
    expect(origin).toBe(ADDRESS);
    expect(asked.get('redirect_uri')).toBe(`${ADDRESS}/api/auth/callback/google`);
  });

  it('sets a cookie that scripts and other sites cannot use', async () => {
    const { cookies } = await aBrowser().signIn(OWNER_EMAIL);

    const cookie = cookies.find(line => line.startsWith('dresser.session_token='));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).not.toMatch(/Secure/i);
  });

  it('ends with signing out', async () => {
    const browser = aBrowser();
    await browser.signIn(OWNER_EMAIL);

    await browser.open('POST', '/api/logout');

    expect((await browser.open('GET', '/api/state')).status).toBe(401);
  });
});

describe('the list of addresses', () => {
  it('sends back an address that is not on it, whatever Google says about it', async () => {
    const eve = aBrowser();

    const back = await eve.signIn('eve@example.com');

    expect(back.sentTo).toContain('error=not_allowed');
    expect(eve.isSignedIn).toBe(false);
    expect((await eve.open('GET', '/api/state')).status).toBe(401);
    expect(dresser.server.people.all()).toHaveLength(1);
  });

  it('lets in an address that is on it, with the name from Google', async () => {
    await aBrowser().signIn(OWNER_EMAIL);
    withEnv({ ALLOWED_EMAILS: 'ben@example.com, zoe@example.com' });
    const ben = aBrowser();

    const back = await ben.signIn('ben@example.com');

    expect(back.sentTo).toBe('/');
    const { me, settings } = await ben.state();
    expect(me).toMatchObject({ name: 'Ben', admin: false });
    expect(settings.name).toBe('Ben');
  });

  it('shuts out somebody who was taken off it at once', async () => {
    withEnv({ ALLOWED_EMAILS: 'ben@example.com, zoe@example.com' });
    const ben = aBrowser();
    await ben.signIn('ben@example.com');

    withEnv({ ALLOWED_EMAILS: 'zoe@example.com' });

    expect((await ben.open('GET', '/api/state')).status).toBe(401);
    expect((await ben.signIn('ben@example.com')).sentTo).toContain('error=not_allowed');
  });
});

describe('a Gmail address with its dots in other places', () => {
  const LISTED = 'NoSuchPerson0@googlemail.com';
  const AS_GOOGLE_WRITES_IT = 'no.such.person.0@gmail.com';

  beforeEach(async () => {
    await aBrowser().signIn(OWNER_EMAIL);
    withEnv({ ALLOWED_EMAILS: LISTED });
  });

  it('is the same person', async () => {
    const kim = aBrowser();

    const back = await kim.signIn(AS_GOOGLE_WRITES_IT);

    expect(back.sentTo).toBe('/');
    const { me } = await kim.state();
    expect(me).toMatchObject({ name: 'Kim Lee', email: 'nosuchperson0@googlemail.com' });
  });

  it('is not the same person at another provider', async () => {
    const back = await aBrowser().signIn('nosuchperson0@example.com');

    expect(back.sentTo).toContain('error=not_allowed');
  });

  it('is out when the address as it was listed is taken off', async () => {
    const kim = aBrowser();
    await kim.signIn(AS_GOOGLE_WRITES_IT);

    withEnv({ ALLOWED_EMAILS: '' });

    expect((await kim.open('GET', '/api/state')).status).toBe(401);
    expect((await aBrowser().signIn(AS_GOOGLE_WRITES_IT)).sentTo).toContain('error=not_allowed');
  });
});

describe('the way back from Google', () => {
  it('cannot be used by somebody else', async () => {
    const { back } = await aBrowser().allowSignIn(OWNER_EMAIL);
    const eve = aBrowser();

    await eve.open('GET', back);

    expect(eve.isSignedIn).toBe(false);
  });

  it('cannot be used twice, not even with the cookies of the first time', async () => {
    const first = aBrowser();
    const { back } = await first.allowSignIn(OWNER_EMAIL);
    await first.open('GET', back);
    expect(first.isSignedIn).toBe(true);
    const second = aBrowser();
    second.cookies = first.cookiesOfTheWayThere();

    await second.open('GET', back);

    expect(second.isSignedIn).toBe(false);
  });

  it.each(['https://evil.example/x', '//evil.example', 'javascript:alert(1)'])(
    'does not lead to %s',
    async callbackURL => {
      const pressed = await aBrowser().open(
        'POST',
        '/api/auth/sign-in/social',
        { provider: 'google', callbackURL },
        { cookie: 'x=1' },
      );

      expect(pressed.status).toBe(403);
    },
  );
});

describe('the sign-in button', () => {
  it('cannot be pressed by another website', async () => {
    const pressed = await aBrowser().open(
      'POST',
      '/api/auth/sign-in/social',
      { provider: 'google', callbackURL: '/' },
      { origin: 'https://evil.example', cookie: 'x=1' },
    );

    expect(pressed.status).toBe(403);
  });

  it('cannot be pressed without the header of the app', async () => {
    const pressed = await aBrowser().open(
      'POST',
      '/api/auth/sign-in/social',
      { provider: 'google' },
      { 'x-dresser': '' },
    );

    expect(pressed.status).toBe(403);
  });

  it('behind https sends cookies only over https, and Google comes back over https', async () => {
    const pressed = await aBrowser().pressSignIn({ origin: 'https://dresser.test:8080' });

    expect(new URL(pressed.body.url).searchParams.get('redirect_uri')).toBe(
      'https://dresser.test:8080/api/auth/callback/google',
    );
    expect(pressed.cookies.length).toBeGreaterThan(0);
    expect(pressed.cookies.every(line => /; Secure/.test(line))).toBe(true);
  });
});
