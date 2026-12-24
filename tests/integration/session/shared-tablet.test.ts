// One tablet on the wall for several people. It shows one of them at a time.
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '../../../server/core/schema.ts';
import { as, OWNER } from '../../../server/core/user.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { type Household, type Person, startHousehold } from '../../fixtures/household.ts';
import { aPhoto } from '../../fixtures/photo.ts';
import type { Client } from '../../fixtures/requests.ts';

let household: Household;
let ann: Person;
let ben: Person;
let zoe: Person;
let tablet: Client;

beforeEach(async () => {
  household = await startHousehold();
  ann = await household.enterOwner();
  ben = await household.letIn('ben@example.com');
  zoe = await household.letIn('zoe@example.com');
  await nameWithATee(ann, 'Ann');
  await nameWithATee(ben, 'Ben');
  tablet = await household.pairTablet(ann, { name: 'Hall' });
});
afterEach(() => household.close());

async function nameWithATee(person: Person, name: string) {
  const { users } = schema;
  household.server.store.db.update(users).set({ name }).where(eq(users.id, person.id)).run();
  await person.post('/api/items', { type: 'tee', name: `${name} tee` });
}
const addBen = () => household.pairTablet(ben, { tablet });
const turnTo = (person: Person, from: Client = tablet) =>
  from.post('/api/wall', { person: person.id });
const itemsOnTablet = async () => (await tablet.state()).items.map(item => item.name);
/** The names on its buttons, with a star at the one it shows: "Ann,Ben*". */
const namesOnTablet = async () =>
  (await tablet.state()).wall?.map(({ name, on }) => name + (on ? '*' : '')).join();
const onlyItemOf = async (person: Person) => (await person.state()).items[0];
const removeTabletOf = async (person: Person) => {
  const [paired] = (await person.state()).tablets;
  await person.delete(`/api/tablets/${paired.id}`);
};

describe('pairing', () => {
  it('shows the name of the first person, because others here could be added', async () => {
    expect(await namesOnTablet()).toBe('Ann*');
  });

  it('adds the next person and shows them, with the cookie and the name it had', async () => {
    const same = await addBen();

    expect(same.cookie).toBe(tablet.cookie);
    expect(await namesOnTablet()).toBe('Ann,Ben*');
    expect(await itemsOnTablet()).toEqual(['Ben tee']);
    expect((await ben.state()).tablets[0].name).toBe('Hall');
  });

  it('twice with the same person is still one tablet', async () => {
    await addBen();

    await addBen();

    expect((await ben.state()).tablets).toHaveLength(1);
  });
});

describe('naming', () => {
  it('gives a tablet the name its person types', async () => {
    const [paired] = (await ann.state()).tablets;

    await ann.patch(`/api/tablets/${paired.id}`, { name: ' Bathroom ' });

    expect((await ann.state()).tablets[0].name).toBe('Bathroom');
  });

  it('refuses an empty name', async () => {
    const [paired] = (await ann.state()).tablets;

    const refused = await ann.patch(`/api/tablets/${paired.id}`, { name: ' ' });

    expect(refused.status).toBe(400);
  });

  it('does not find the tablet of somebody else', async () => {
    const [paired] = (await ann.state()).tablets;

    const refused = await ben.patch(`/api/tablets/${paired.id}`, { name: 'Mine' });

    expect(refused.status).toBe(404);
    expect((await ann.state()).tablets[0].name).toBe('Hall');
  });
});

describe('the wall that is showing', () => {
  beforeEach(addBen);

  it('is the only one that can be changed', async () => {
    const annsTee = await onlyItemOf(ann);
    const bensTee = await onlyItemOf(ben);

    const onAnns = await tablet.post('/api/piece', { id: annsTee.id, to: 'basket' });
    await tablet.post('/api/piece', { id: bensTee.id, to: 'basket' });

    expect(onAnns.status, 'not while it shows Ben').toBe(404);
    expect((await onlyItemOf(ben)).status).toBe('basket');
  });

  it('can be turned to another person of the tablet', async () => {
    expect((await turnTo(ann)).status).toBe(200);

    expect(await itemsOnTablet()).toEqual(['Ann tee']);
  });

  it('cannot be turned to somebody who was never paired, nor from a phone', async () => {
    expect((await turnTo(zoe)).status).toBe(404);
    expect((await turnTo(ben, ann)).status).toBe(400);
  });

  it.each(['/api/people', '/api/secrets', '/api/export'])('does not open %s', async url => {
    expect((await tablet.get(url)).status).toBe(403);
  });

  it('is the only one whose pictures are shown', async () => {
    const annsPhoto = await photographItemOf(ann);
    const bensPhoto = await photographItemOf(ben);
    const statuses = async () => [
      (await tablet.get('/media/' + annsPhoto)).status,
      (await tablet.get('/media/' + bensPhoto)).status,
    ];

    await turnTo(ann);
    expect(await statuses()).toEqual([200, 403]);

    await turnTo(ben);
    expect(await statuses()).toEqual([403, 200]);
  });
});

describe('leaving the tablet', () => {
  beforeEach(addBen);

  it('takes nobody else along, and the last one ends it', async () => {
    await removeTabletOf(ben);
    expect(await itemsOnTablet()).toEqual(['Ann tee']);
    expect((await ann.state()).tablets).toHaveLength(1);

    await removeTabletOf(ann);
    expect((await tablet.get('/api/state')).status).toBe(401);
  });

  it('happens to somebody who is taken off the list, and it goes on with whoever is left', async () => {
    withEnv({ ALLOWED_EMAILS: '' });

    await household.restart();

    expect((await tablet.state()).who).toBe(OWNER);
  });
});

const photographItemOf = async (person: Person) => {
  const { id } = await onlyItemOf(person);
  const { store, media } = household.server;
  return as(person.id, async () => {
    const photo = await media.save(await aPhoto(), 'front');
    store.change(() =>
      store.put('item', { ...store.need('item', id), photos: { front: photo.id } }),
    );
    return photo.id;
  });
};
