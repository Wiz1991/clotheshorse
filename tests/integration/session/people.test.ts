// Several people on one server and in one database: nothing of one reaches another.
import type { AddressInfo } from 'node:net';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '../../../server/core/schema.ts';
import { as, OWNER } from '../../../server/core/user.ts';
import { MACHINE } from '../../fakes/machine.ts';
import { type Household, type Person, startHousehold } from '../../fixtures/household.ts';
import { aPhoto } from '../../fixtures/photo.ts';
import { routes } from '../../fixtures/routes.ts';

vi.mock('fastify', async load =>
  (await import('../../fixtures/routes.ts')).recordRoutes(await load()),
);

let household: Household;
let ann: Person;
let ben: Person;

beforeEach(async () => {
  household = await startHousehold();
  ann = await household.enterOwner();
  ben = await household.letIn('ben@example.com');
});
afterEach(() => household.close());

describe('every route, called with everything that belongs to somebody else', () => {
  it.each([
    ['Ben', 'Ann'],
    ['Ann', 'Ben'],
  ])(
    'shows %s nothing of %s and changes nothing',
    async callerName => {
      const [caller, other] = callerName === 'Ben' ? [ben, ann] : [ann, ben];
      const thingsOf = {
        [ann.id]: await furnish(ann, 'annsecret'),
        [ben.id]: await furnish(ben, 'bensecret'),
      };
      const things = thingsOf[other.id];
      const before = savedRowsOf(other.id);

      const { leaks, accepted } = await callEveryRoute(caller, things);

      expect(routes.size).toBeGreaterThan(75);
      expect(leaks).toEqual([]);
      expect(savedRowsOf(other.id)).toBe(before);
      // what somebody else's id got into is this person's own list, and it leads nowhere
      expect(accepted.length).toBeGreaterThan(20);
      for (const route of [
        'PATCH /api/items/:id',
        'POST /api/undo/:token',
        'GET /media/:id',
        'GET /media/:id/tile',
      ]) {
        expect(accepted).not.toContain(route);
      }
      expect(JSON.stringify(await caller.state())).not.toContain(things.word);
    },
    60_000,
  );

  it('works for the person themselves, so the calls above really try something', async () => {
    const { accepted } = await callEveryRoute(ann, await furnish(ann, 'annsecret'));

    for (const route of [
      'PATCH /api/items/:id',
      'POST /api/items/bulk',
      'POST /api/wear',
      'PATCH /api/plans/:id',
      'PATCH /api/trips/:id',
      'PATCH /api/outfits/:id',
      'PATCH /api/tryon/:id',
      'PATCH /api/deals/:id',
      'PATCH /api/watches/:id',
      'DELETE /api/body/photos/:id',
      'DELETE /api/tablets/:id',
      'POST /api/notices/:id/dismiss',
      'GET /api/secrets',
    ]) {
      expect(accepted, route).toContain(route);
    }
  }, 60_000);
});

describe('without a user', () => {
  it('nothing can be read or written, wherever it is asked from', () => {
    const { store, secrets, jobs } = household.server;

    for (const attempt of [
      () => store.all('item'),
      () => store.kv('settings'),
      () => store.settings(),
      () => store.change(() => store.setKv('x', 1)),
      () => secrets.get('mail'),
      () => jobs.add('x'),
    ]) {
      expect(attempt).toThrow('Nobody is signed in');
    }
  });
});

describe('news of changes', () => {
  it('reaches those whose change it was, and not others', async () => {
    const news = await listenToEvents(ben);
    await expect.poll(() => news.received.length).toBe(1);

    await ann.post('/api/sample');
    await sleep(150);
    expect(news.received).toHaveLength(1);

    await ben.post('/api/items', { type: 'tee', name: 'x' });
    await expect.poll(() => news.received.length).toBeGreaterThan(1);
    news.stop();
  });
});

describe('who is calling', () => {
  const CLAIMS_TO_BE_THE_OWNER = {
    headers: {
      'x-user': OWNER,
      'x-dresser-user': OWNER,
      'x-forwarded-user': OWNER,
      me: OWNER,
      role: 'owner',
    },
  };

  it('is not taken from a header or an address', async () => {
    await ann.post('/api/items', { type: 'tee', name: 'annsecret' });

    const seenByBen = await ben.get('/api/state?me=owner&who=owner', CLAIMS_TO_BE_THE_OWNER);
    const seenByStranger = await household.stranger.get('/api/state', CLAIMS_TO_BE_THE_OWNER);

    expect(seenByBen.status).toBe(200);
    expect(seenByBen.text).not.toContain('annsecret');
    expect(seenByStranger.status).toBe(401);
  });

  it('is not taken from a cookie that was changed', async () => {
    const forged = household.client(ben.cookie.replace(/=.{6}/, '=AAAAAA'));

    expect((await forged.get('/api/state')).status).toBe(401);
  });

  it('can only be refused, never let in, by what an open page says', async () => {
    const statusOnPageOf = async (client: { post: Person['post'] }, pageOwner: string) => {
      const options = { headers: { 'x-dresser-who': pageOwner } };
      return (await client.post('/api/items', { type: 'tee', name: 'y' }, options)).status;
    };

    expect(await statusOnPageOf(ben, OWNER), "Ben on Ann's page").toBe(409);
    expect(await statusOnPageOf(ben, ben.id), 'Ben on his own page').toBe(200);
    expect(await statusOnPageOf(ann, ben.id), "Ann on Ben's page").toBe(409);
    expect(await statusOnPageOf(household.stranger, OWNER), "a stranger on Ann's page").toBe(401);
  });
});

describe('work in the background', () => {
  it('is done for whoever asked, heavy work one at a time with everybody getting a turn', async () => {
    const { jobs, store } = household.server;
    let running = 0;
    let mostAtOnce = 0;
    const order: string[] = [];
    const heavyWork = async ({ name }: { name: string }) => {
      running++;
      mostAtOnce = Math.max(mostAtOnce, running);
      order.push(name);
      await sleep(30);
      store.change(() => store.setKv('done for', name));
      running--;
    };
    jobs.on('test.heavy', heavyWork, { lane: 'cpu' });
    jobs.start();

    for (let round = 0; round < 3; round++) {
      as(ann.id, () => jobs.add('test.heavy', { name: 'a' }));
      as(ben.id, () => jobs.add('test.heavy', { name: 'b' }));
    }
    await expect.poll(() => order.length, { timeout: 5000 }).toBe(6);
    await jobs.idle();

    expect(mostAtOnce).toBe(1);
    expect(order.join('')).toMatch(/^(ab){3}$|^(ba){3}$/);
    expect(as(ann.id, () => store.kv('done for'))).toBe('a');
    expect(as(ben.id, () => store.kv('done for'))).toBe('b');
  });

  it('that repeats runs once for each person, with their own data', async () => {
    const { jobs, store } = household.server;
    as(ann.id, () => store.change(() => store.setKv('name', 'a')));
    as(ben.id, () => store.change(() => store.setKv('name', 'b')));
    jobs.start();

    const turns: string[] = [];
    jobs.every(6e5, () => turns.push(store.settings().country + store.kv('name')), 1);

    await expect.poll(() => turns.join()).toBe('GBa,GBb');
  });
});

describe('one washing machine for the home', () => {
  const offeredTo = async (person: Person) => (await person.get('/api/machine/home')).body.data;
  const giveAnnTheMachine = () => {
    const { store } = household.server;
    as(ann.id, () => store.change(() => store.setKv('machine', MACHINE)));
  };

  it('is offered to the next person once somebody has it', async () => {
    expect(await offeredTo(ben)).toEqual([]);

    giveAnnTheMachine();

    expect(await offeredTo(ben)).toEqual([{ brand: 'Norda', model: 'WX 840' }]);
    expect(await offeredTo(ann)).toEqual([]);
  });

  it('can be taken over when it is there', async () => {
    giveAnnTheMachine();

    const other = await ben.post('/api/machine/home', { brand: 'Norda', model: 'other' });
    const same = await ben.post('/api/machine/home', { brand: 'Norda', model: 'WX 840' });

    expect(other.status).toBe(404);
    expect(same.status).toBe(200);
    expect((await ben.state()).machine).toMatchObject({ state: 'ready' });
  });

  it('keeps changes of one person to that person', async () => {
    giveAnnTheMachine();
    await ben.post('/api/machine/home', { brand: 'Norda', model: 'WX 840' });

    await ben.patch('/api/machine', { programmes: [] });

    expect((await ann.state()).machine!.programmes).toHaveLength(MACHINE.programmes.length);
  });
});

/* ---------- a wardrobe with one of everything ---------- */
type Things = Awaited<ReturnType<typeof furnish>>;

/** One of everything, each with a word in it that must never turn up at somebody else's. Gives the ids that go into addresses and bodies. */
const furnish = (person: Person, word: string) =>
  as(person.id, async () => {
    const { store } = household.server;
    const prefix = word.slice(0, 3);
    const photos = await savePhotos();
    await person.post('/api/sample');
    const ids = saveOneOfEach(prefix, word, photos);
    saveWhatHasNoId(word);
    const changed = await person.patch(`/api/items/${ids.item}`, { brand: word });
    const tablet = await household.pairTablet(person, { name: word });
    return {
      ...ids,
      ...photos,
      word,
      user: person.id,
      undo: changed.body.undo as string,
      tablet: tablet.cookie,
      tabletId: store.all('tablet')[0].id,
    };
  });

async function savePhotos() {
  const save = async (kind: string) => (await household.server.media.save(await aPhoto(), kind)).id;
  return {
    front: await save('front'),
    label: await save('label'),
    body: await save('body'),
    tried: await save('tryon'),
    candidate: await save('flat'),
  };
}

function saveOneOfEach(
  prefix: string,
  word: string,
  photos: Awaited<ReturnType<typeof savePhotos>>,
) {
  const { store } = household.server;
  const now = Date.now();
  const ids = {
    item: `${prefix}-item`,
    shoes: `${prefix}-shoes`,
    plan: `${prefix}-plan`,
    trip: `${prefix}-trip`,
    outfit: `${prefix}-outfit`,
    draft: `${prefix}-draft`,
    flat: `${prefix}-flat`,
    tryon: `${prefix}-try`,
    deal: `${prefix}-deal`,
    watch: `${prefix}-watch`,
    notice: `${prefix}-notice`,
  };
  const jumper = store.need('item', 's7');
  store.change(() => {
    store.put('item', {
      ...jumper,
      id: ids.item,
      name: word,
      notes: word,
      photos: { front: photos.front, label: photos.label },
      sample: undefined,
    });
    store.put('item', { ...jumper, id: ids.shoes, type: 'sneaker', name: word });
    store.put('plan', {
      id: ids.plan,
      title: word,
      occ: 'smartcasual',
      at: now + 36e5,
      source: 'you',
    });
    store.put('outfit', {
      id: ids.outfit,
      name: word,
      ids: [ids.item, ids.shoes],
      created: now,
    });
    store.put('trip', {
      id: ids.trip,
      place: word,
      from: now,
      days: 3,
      acts: [],
      packed: [ids.item],
      state: 'planned',
    });
    store.put('draft', {
      id: ids.draft,
      from: 'photos',
      state: 'ready',
      item: { type: 'tee', name: word, photos: { front: photos.front } },
      unsure: [],
      created: now,
    });
    store.put('flatlay', {
      id: ids.flat,
      itemId: ids.item,
      state: 'ready',
      candidates: [{ media: photos.candidate, model: 'x', score: 1, checks: [] }],
      created: now,
    });
    store.put('tryon', {
      id: ids.tryon,
      ids: [ids.item],
      photo: photos.body,
      state: 'ready',
      media: photos.tried,
      created: now,
    });
    store.put('bodyphoto', { id: photos.body, kind: 'front', at: now });
    store.put('deal', {
      id: ids.deal,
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
      id: ids.watch,
      url: 'https://shop.example/y',
      title: word,
      state: 'on',
    });
    store.put('notice', { id: ids.notice, key: prefix, kind: 'wash', title: word, at: now });
  });
  return ids;
}

/** Settings, the mailbox, the talk with the assistant and the washing machine: one per person. */
function saveWhatHasNoId(word: string) {
  const { store, secrets } = household.server;
  store.change(() =>
    store.setSettings({
      adultConfirmed: true,
      place: { name: word, lat: 1, lon: 1 },
      ntfy: `https://ntfy.example/${word}`,
      calendars: [`https://cal.example/${word}.ics`],
      look: { note: word },
    }),
  );
  secrets.set(
    'mail',
    JSON.stringify({ host: 'imap.example', port: 993, user: `${word}@example.com`, pass: word }),
  );
  store.setKv('chat', {
    messages: [{ id: 'c1', role: 'user', parts: [{ type: 'text', text: word }] }],
  });
  store.setKv('machine', {
    brand: word,
    model: word,
    spins: [],
    drawer: {},
    programmes: [],
    notes: [],
    state: 'ready',
    at: Date.now(),
  });
}

/** Every row of a person in every table, apart from what the app does by itself in the background. */
function savedRowsOf(userId: string) {
  const BY_ITSELF = ['sessions', 'jobs', 'integrations', 'spend'];
  const tables = Object.entries(schema as Record<string, any>).filter(
    ([name, table]) => table?.userId && !BY_ITSELF.includes(name),
  );
  const isByPerson = (row: { key?: string }) =>
    row.key !== 'rev' && !/^(deals|calendar|weather|washdays)/.test(row.key ?? '');
  const rows = tables.map(([name, table]) => [
    name,
    household.server.store.db
      .select()
      .from(table)
      .where(eq(table.userId, userId))
      .all()
      .filter(isByPerson),
  ]);
  return JSON.stringify(rows);
}

/* ---------- calling every route ---------- */
/** They end the session, or never end. */
const SKIPPED = ['POST /api/logout', 'GET /api/events', 'GET /api/auth/*', 'POST /api/auth/*'];
/** A shop or a model that is not there. */
const OUTSIDE_IS_AWAY = [502, 503];

/** Every route there is, called by one person with everything in `things`. Gives what went wrong, and the routes that said yes. */
async function callEveryRoute(caller: Person, things: Things) {
  const leaks: string[] = [];
  const accepted: string[] = [];
  for (const route of routesInOrder()) {
    const [method, url] = route.split(' ');
    for (const id of inUrl(url, things)) {
      const address = url.replace(/:\w+/g, id).replace('*', 'zz9');
      const body = method === 'GET' ? undefined : inBody(route, things);
      const { status, text } = await caller.request(method, address, body);
      if (status < 400) {
        accepted.push(route);
      }
      if (status >= 500 && !OUTSIDE_IS_AWAY.includes(status)) {
        leaks.push(`${route}: ${status} ${text.slice(0, 200)}`);
      }
      const saysItBack = route === 'POST /api/lookup';
      const textWithoutBody = body ? text.replaceAll(JSON.stringify(body), '') : text;
      if (textWithoutBody.includes(things.word) && !saysItBack) {
        leaks.push(`${route} says ${things.word}: ${text.slice(0, 200)}`);
      }
      if (url.startsWith('/media/:id') && status !== 404) {
        leaks.push(`${route} ${status}`);
      }
    }
  }
  return { leaks, accepted };
}

/** By name, with deleting last: nothing can be changed after it was deleted. */
function routesInOrder() {
  const isDeleting = (route: string) => Number(route.startsWith('DELETE'));
  return [...routes]
    .filter(route => !SKIPPED.includes(route))
    .sort((one, other) => isDeleting(one) - isDeleting(other) || one.localeCompare(other));
}

/** Which ids of the other person go into an address. */
function inUrl(url: string, things: Things): string[] {
  if (url.startsWith('/media/')) {
    return [things.front, things.label, things.body, things.tried, things.candidate];
  }
  const idsByPart: [part: string, ids: string[]][] = [
    ['/items/', [things.item]],
    ['/outfits/', [things.outfit]],
    ['/plans/', [things.plan]],
    ['/trips/', [things.trip]],
    ['/drafts/', [things.draft]],
    ['/flatlays/', [things.flat]],
    ['/body/photos/', [things.body]],
    ['/tryon/', [things.tryon]],
    ['/deals/', [things.deal]],
    ['/watches/', [things.watch]],
    ['/notices/', [things.notice]],
    ['/tablets/', [things.tabletId]],
    ['/undo/', [things.undo]],
    ['/integrations/', ['calendar', 'mail']],
  ];
  return idsByPart.find(([part]) => url.includes(part))?.[1] ?? ['zz9'];
}

/** What goes into the body of a route. One that takes ids needs a line here. */
function inBody(route: string, things: Things): unknown {
  const { item, shoes, front, label } = things;
  const bodies: Record<string, unknown> = {
    'POST /api/items': { type: 'tee', name: 'Mine', photos: { front, label } },
    'PATCH /api/items/:id': { name: 'taken' },
    'POST /api/items/bulk': { ids: [item], tag: 'taken' },
    'POST /api/items/:id/label': { media: label },
    'POST /api/wear': { ids: [item, shoes], occ: 'smartcasual', planId: things.plan },
    'POST /api/piece': { id: item, to: 'basket' },
    'POST /api/return': { to: { [item]: 'basket' } },
    'POST /api/home': { on: true },
    'POST /api/outfits': { name: 'Mine', ids: [item, things.shoes] },
    'PATCH /api/outfits/:id': { name: 'taken' },
    'POST /api/feedback': { ids: [item], like: 1 },
    'POST /api/laundry/basket': { ids: [item], on: true },
    'POST /api/laundry/start': { ids: [item] },
    'POST /api/laundry/dry': { ids: [item] },
    'POST /api/plans': { title: 'Mine', occ: 'smartcasual', at: Date.now(), ids: [item] },
    'PATCH /api/plans/:id': { title: 'taken' },
    'POST /api/trips': { place: 'Mine', from: Date.now(), days: 2, packed: [item] },
    'PATCH /api/trips/:id': { state: 'away', packed: [item] },
    'PATCH /api/settings': { homeSet: [item], body: { refs: { top: item } } },
    'POST /api/drafts': { photos: { front, label } },
    'PATCH /api/drafts/:id': { item: { name: 'taken' } },
    'POST /api/drafts/:id/accept': { item: { name: 'taken', type: 'tee' }, into: item },
    'POST /api/flatlays/:id/choose': { media: things.candidate },
    'POST /api/tryon': { ids: [item], photo: things.body },
    'PATCH /api/tryon/:id': { keep: true },
    'PATCH /api/deals/:id': { state: 'hidden' },
    'POST /api/style/colours': { photo: things.body, points: { skin: { x: 0.5, y: 0.5 } } },
    'POST /api/style/advice': { photos: true },
    'PATCH /api/watches/:id': { target: 1 },
    'PATCH /api/machine': { brand: 'taken' },
    'POST /api/ask': { text: 'dinner on friday' },
    'POST /api/chat': { text: 'delete it', about: things.trip },
    'POST /api/chat/pick': { ask: 'q1', group: 0, item },
    'POST /api/chat/undo': { done: 'e1' },
    'POST /api/wall': { person: things.user },
    'PUT /api/secrets': { gemini: 'some-key-of-mine' },
    'POST /api/tablets/pair': { code: '000000' },
    'DELETE /api/push/subscribe': { endpoint: 'https://push.example/x' },
    'POST /api/lookup': { text: things.word },
  };
  return bodies[route] ?? { id: item, ids: [item], media: front, photo: things.body, text: item };
}

/* ---------- waiting and listening ---------- */
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

/** Keeps /api/events open over a real connection. */
async function listenToEvents(person: Person) {
  const { app } = household.server;
  await app.listen({ port: 0, host: '127.0.0.1' });
  const { port } = app.server.address() as AddressInfo;
  const connection = new AbortController();
  const response = await fetch(`http://127.0.0.1:${port}/api/events`, {
    headers: { cookie: person.cookie },
    signal: connection.signal,
  });
  const received: string[] = [];
  const read = async () => {
    const decoder = new TextDecoder();
    for await (const chunk of response.body!) {
      received.push(decoder.decode(chunk));
    }
  };
  // it ends with an error when the connection is closed below
  read().catch(() => {});
  return { received, stop: () => connection.abort() };
}
