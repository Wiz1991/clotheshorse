// Who may come in: only the addresses in OWNER_EMAIL and ALLOWED_EMAILS, decided on the server alone.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '../../../server/core/schema.ts';
import { OWNER } from '../../../server/core/user.ts';
import { oneTime } from '../../../server/modules/session/auth.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { type Household, type Person, startHousehold } from '../../fixtures/household.ts';
import { OWNER_EMAIL } from '../../fixtures/session.ts';

let household: Household;
let ann: Person;

beforeEach(async () => {
  household = await startHousehold();
  ann = await household.enterOwner();
});
afterEach(() => household.close());

const itemNames = async (person: Person) => (await person.state()).items.map(item => item.name);

describe('the list of addresses', () => {
  it('keeps out an address that is not on it', async () => {
    await expect(household.enter('eve@example.com')).rejects.toThrow('was not signed in');

    expect(household.server.people.all()).toHaveLength(1);
  });

  it('may have capitals, spaces, commas and semicolons, and words that are no address let nobody in', async () => {
    withEnv({ ALLOWED_EMAILS: ' Ben@Example.com ;zoe@example.com, not an address' });

    const ben = await household.enter('ben@example.com');

    expect((await ben.get('/api/state')).status).toBe(200);
    for (const word of ['not', 'an', 'address', '']) {
      await expect(household.enter(word), word).rejects.toThrow();
    }
  });

  it('cannot be seen or changed in the app, not even by the owner', async () => {
    const ben = await household.letIn('ben@example.com');
    const eve = { email: 'eve@example.com' };

    for (const person of [ann, ben]) {
      expect((await person.get('/api/people')).status).toBe(404);
      expect((await person.post('/api/people', eve)).status).toBe(404);
      expect((await person.post('/api/people/remove', eve)).status).toBe(404);
    }
  });
});

describe('somebody who is taken off the list', () => {
  let ben: Person;
  beforeEach(async () => {
    ben = await household.letIn('ben@example.com');
    await ben.post('/api/items', { type: 'tee', name: 'Ben tee' });
  });
  const takeBenOff = () => withEnv({ ALLOWED_EMAILS: 'zoe@example.com' });

  it('is out with the next request', async () => {
    takeBenOff();

    expect((await ben.get('/api/state')).status).toBe(401);
  });

  it('is out on tablets too with the next start, and cannot come back', async () => {
    const tablet = await household.pairTablet(ben);
    expect((await tablet.state()).items).toHaveLength(1);
    takeBenOff();

    await household.restart();

    expect((await ben.get('/api/state')).status).toBe(401);
    expect((await tablet.get('/api/state')).status).toBe(401);
    await expect(household.enter('ben@example.com')).rejects.toThrow();
    expect((await ann.state()).items).toEqual([]);
  });

  it('finds the wardrobe again when let in again, but the old sign-in is gone', async () => {
    takeBenOff();
    await household.restart();
    withEnv({ ALLOWED_EMAILS: 'ben@example.com' });

    expect((await ben.get('/api/state')).status).toBe(401);
    const back = await household.enter('ben@example.com');

    expect(back.id).toBe(ben.id);
    expect(await itemNames(back)).toEqual(['Ben tee']);
  });
});

describe('the address of the owner', () => {
  beforeEach(() => ann.post('/api/items', { type: 'tee', name: 'Mine' }));

  it('keeps the wardrobe and the sign-in over a restart', async () => {
    await household.restart();

    expect((await ann.state()).items).toHaveLength(1);
  });

  it('hands over the wardrobe when it changes, and shuts the old address out', async () => {
    withEnv({ OWNER_EMAIL: 'New@Example.com' });
    await household.restart();

    expect((await ann.get('/api/state')).status).toBe(401);
    await expect(household.enter(OWNER_EMAIL)).rejects.toThrow();
    const newOwner = await household.enter('new@example.com');
    expect(newOwner.id).toBe(OWNER);
    expect(await itemNames(newOwner)).toEqual(['Mine']);
    expect((await newOwner.state()).me).toMatchObject({ email: 'new@example.com', admin: true });
  });

  it('cannot become one that already has a wardrobe here', async () => {
    await household.letIn('ben@example.com');
    withEnv({ OWNER_EMAIL: 'ben@example.com' });

    await expect(household.restart()).rejects.toThrow('OWNER_EMAIL belongs to somebody');
  });
});

describe('a link from the server', () => {
  const linksLeft = () => household.server.store.db.select().from(schema.verifications).all();

  it('signs in once', async () => {
    const token = await oneTime(household.server.auth, OWNER_EMAIL);
    const open = () =>
      household.stranger.get(`/api/auth/magic-link/verify?token=${token}&callbackURL=%2F`);

    const first = await open();
    const second = await open();

    expect(first.cookies.some(line => /^dresser\.session_token=[^;]/.test(line))).toBe(true);
    expect(second.cookies.some(line => /^dresser\.session_token=[^;]/.test(line))).toBe(false);
    expect(linksLeft()).toHaveLength(0);
  });

  it.each(['/api/auth/sign-in/magic-link', '/api/auth/sign-in/email', '/api/auth/sign-up/email'])(
    'cannot be asked for from outside, nor a password used: %s',
    async url => {
      const answer = await household.stranger.post(url, {
        email: OWNER_EMAIL,
        password: 'long enough',
        name: 'x',
        callbackURL: '/',
      });

      expect([400, 404]).toContain(answer.status);
      expect(linksLeft()).toHaveLength(0);
    },
  );
});
