// What the Shortcut on an iPhone may do with the key it was given: add things for one person, and nothing else.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '../../../server/core/schema.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { type Household, type Person, startHousehold } from '../../fixtures/household.ts';
import { aPhoto } from '../../fixtures/photo.ts';

const LINK = 'https://shop.example/shirt-1023456002.html';

let household: Household;
let ann: Person;
let ben: Person;

beforeEach(async () => {
  household = await startHousehold();
  ann = await household.enterOwner();
  ben = await household.letIn('ben@example.com');
});
afterEach(() => household.close());

const makeKey = async (person: Person): Promise<string> =>
  (await person.post('/api/share-key')).body.data.key;
/** As the Shortcut does it: no cookie, and not the header of the app. */
const share = (key: string, body: unknown, headers: Record<string, string> = {}) =>
  household.stranger.post(`/api/share/${key}`, body, { headers: { 'x-dresser': '', ...headers } });
async function sharePhoto(key: string, photo: Buffer) {
  const form = new Response(
    (() => {
      const data = new FormData();
      data.append('file', new Blob([new Uint8Array(photo)], { type: 'image/jpeg' }), 'photo.jpg');
      return data;
    })(),
  );
  const type = form.headers.get('content-type')!;
  return share(key, Buffer.from(await form.arrayBuffer()), { 'content-type': type });
}

describe('sharing with the key', () => {
  it('puts a link where new clothes are checked', async () => {
    const answer = await share(await makeKey(ann), { text: `Look at this ${LINK}`, to: 'own' });

    expect(answer.status).toBe(200);
    expect(answer.headers['content-type']).toContain('text/plain');
    expect(answer.text).toBe('Added. Check it in Komoda under Add');
    expect((await ann.state()).drafts).toMatchObject([{ from: 'link' }]);
    expect((await ben.state()).drafts).toEqual([]);
  });

  it('follows the price of something that is wanted, once', async () => {
    const key = await makeKey(ben);

    await share(key, { text: LINK, to: 'want' });
    const again = await share(key, { text: LINK, to: 'want' });

    expect(again.text).toBe('Added to Wanted');
    const state = await ben.state();
    expect(state.watches).toMatchObject([{ url: LINK, state: 'on' }]);
    expect(state.drafts).toEqual([]);
    expect((await ann.state()).watches).toEqual([]);
  });

  it('takes a photo, and starts reading it', async () => {
    const answer = await sharePhoto(await makeKey(ann), await aPhoto());

    expect(answer.text).toBe('Photo added. Check it in Komoda under Add');
    const [draft] = (await ann.state()).drafts;
    expect(draft.from).toBe('photos');
    expect((await ann.get(`/media/${draft.item.photos!.front}`)).status).toBe(200);
  });

  it.each([
    ['words without a link', { text: 'a blue shirt' }, 422, /no link/],
    ['nothing', undefined, 422, /no link/],
    ['a place that does not exist', { text: LINK, to: 'bin' }, 400, /\w+/],
  ])('says in words what is wrong with %s', async (_what, body, status, words) => {
    const answer = await share(await makeKey(ann), body);

    expect(answer.status).toBe(status);
    expect(answer.text).toMatch(words);
    expect(answer.text).not.toMatch(/[{}"]/);
    expect((await ann.state()).watches).toEqual([]);
  });

  it('says so when the photo cannot be read', async () => {
    const answer = await sharePhoto(await makeKey(ann), Buffer.from('not a picture'));

    expect(answer.status).toBeGreaterThanOrEqual(400);
    expect(answer.text).not.toMatch(/[{}"]/);
    expect((await ann.state()).drafts).toEqual([]);
  });
});

describe('the key', () => {
  it('opens nothing else', async () => {
    const key = await makeKey(ann);
    const { stranger } = household;

    expect((await stranger.get(`/api/share/${key}`)).status).toBe(401);
    const attempts: Record<string, string>[] = [
      { authorization: `Bearer ${key}` },
      { cookie: `dresser_wall=${key}` },
    ];
    for (const headers of attempts) {
      expect((await stranger.get('/api/state', { headers })).status).toBe(401);
      expect((await stranger.post('/api/sample', {}, { headers })).status).toBe(401);
    }
  });

  it('is the only thing that counts: somebody signed in gets nowhere without it', async () => {
    const answer = await ann.post('/api/share/wrong', { text: LINK });

    expect(answer.status).toBe(401);
    expect(answer.text).toBe('This address no longer works. Set up sharing again in Komoda.');
    expect((await ann.state()).drafts).toEqual([]);
  });

  it('adds for its own person, also when somebody else is signed in there', async () => {
    const key = await makeKey(ann);

    await ben.post(`/api/share/${key}`, { text: LINK });

    expect((await ann.state()).drafts).toHaveLength(1);
    expect((await ben.state()).drafts).toEqual([]);
  });

  it('stops working when a new one is made', async () => {
    const old = await makeKey(ann);
    const current = await makeKey(ann);

    expect((await share(old, { text: LINK })).status).toBe(401);
    expect((await share(current, { text: LINK })).status).toBe(200);
  });

  it('stops working when sharing is turned off, and that of others does not', async () => {
    const keyOfAnn = await makeKey(ann);
    const keyOfBen = await makeKey(ben);

    await ann.delete('/api/share-key');

    expect((await ann.get('/api/share-key')).body.data.key).toBeNull();
    expect((await share(keyOfAnn, { text: LINK })).status).toBe(401);
    expect((await share(keyOfBen, { text: LINK })).status).toBe(200);
  });

  it('stops working for somebody who is taken off the list, and does not come back with them', async () => {
    const key = await makeKey(ben);

    withEnv({ ALLOWED_EMAILS: undefined });
    expect((await share(key, { text: LINK })).status).toBe(401);

    await household.restart();
    await household.letIn('ben@example.com');
    expect((await share(key, { text: LINK })).status).toBe(401);
  });

  it('is never shown again nor stored as it is, only when it was used', async () => {
    const key = await makeKey(ann);
    expect((await ann.get('/api/share-key')).body.data.key).toEqual({
      created: expect.any(Number),
      used: null,
    });

    await share(key, { text: LINK });

    const shown = await ann.get('/api/share-key');
    expect(shown.body.data.key.used).toBeGreaterThan(0);
    const stored = household.server.store.db.select().from(schema.shareKeys).all();
    expect(shown.text + JSON.stringify(stored)).not.toContain(key);
  });
});

describe('the Shortcut', () => {
  const FILE = '/api/shortcut/Komoda.shortcut';
  const isOffered = async () => (await ann.get('/api/share-key')).body.data.hasShortcut;

  it('is only offered when whoever runs the server has put it there', async () => {
    expect(await isOffered()).toBe(false);
    expect((await household.stranger.get(FILE)).status).toBe(404);

    writeFileSync(join(household.server.dir, 'Komoda.shortcut'), 'AEA1');

    expect(await isOffered()).toBe(true);
    const answer = await household.stranger.get(FILE);
    expect(answer.text).toBe('AEA1');
    expect(answer.headers['content-disposition']).toContain('Komoda.shortcut');
  });
});
