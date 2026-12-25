// What does not depend on any screen: the container itself, its data, and the rules of its API. Runs once, not per screen size.
import { randomBytes } from 'node:crypto';
import { dryHours, where } from '../../shared/logic.ts';
import type { State } from '../../shared/types.ts';
import { docker, IMAGE } from './support/docker.ts';
import { Dresser, itemIn, outingsIn } from './support/dresser.ts';
import { asForm, garment } from './support/pictures.ts';
import { CLOTHES } from './support/sample.ts';
import { makePairingCode } from './support/tablet.ts';
import { expect, test } from './support/test.ts';
import { DAY, HOUR, MINUTE } from './support/time.ts';

const { whiteTee, blackTee, stripedTee, rollNeck, indigoJeans, trainers } = CLOTHES;
const BEN = 'ben@example.com';
const NOT_ON_THE_LIST = /not on the list/;
const SIGNED_OUT = { status: 401 };

type Part = keyof State;
/** What a person would miss. */
const HISTORY: Part[] = ['items', 'plans', 'trips', 'day', 'again', 'log'];
const EVERYTHING: Part[] = [...HISTORY, 'wearing', 'settings'];

/** What follows from the forecast is worked out in the background, so it is left out. */
const withoutSky = ({ trips }: State) =>
  trips.map(({ temp: _temp, rain: _rain, how: _how, ...trip }) => trip);
const partOf = (state: State, part: Part) => (part === 'trips' ? withoutSky(state) : state[part]);

function expectSame(before: State, after: State, parts = EVERYTHING) {
  for (const part of parts) {
    expect(partOf(after, part), part).toEqual(partOf(before, part));
  }
}

const nameWhiteTee = (dresser: Dresser, name: string) =>
  dresser.call('PATCH', `/api/items/${whiteTee}`, { name });

async function uploadPhoto(dresser: Dresser): Promise<string> {
  const photo = await asForm(garment(), { kind: 'front' });
  const { data } = await dresser.call('POST', '/api/media', photo);
  return data.id;
}

/** Pairs a tablet and gives its cookie. */
async function pairTablet(dresser: Dresser) {
  const code = await makePairingCode(dresser);
  const answer = await fetch(`${dresser.url}/api/tablets/pair`, {
    method: 'POST',
    headers: { 'x-dresser': '1', 'content-type': 'application/json' },
    body: JSON.stringify({ code, name: 'Hall' }),
  });
  expect(answer.status).toBe(200);
  return answer.headers.getSetCookie()[0].split(';')[0];
}

/** A wardrobe with something in every corner: a photo, a day with two outfits, a wash, a key, a paired tablet. */
async function furnish(dresser: Dresser) {
  const photoId = await uploadPhoto(dresser);
  await dresser.call('PATCH', `/api/items/${whiteTee}`, {
    name: 'Kept',
    photos: { front: photoId },
  });
  await dresser.call('PATCH', '/api/settings', { ntfy: 'https://ntfy.sh/kept-secret' });
  await dresser.call('POST', '/api/wear', {
    ids: [stripedTee, indigoJeans, trainers],
    occ: 'casual',
  });
  await dresser.call('POST', '/api/wear', { ids: [blackTee, indigoJeans], occ: 'smartcasual' });
  await dresser.call('POST', '/api/piece', { id: stripedTee, to: 'basket' });
  await dresser.call('POST', '/api/laundry/start', { load: 'dark', minutesAgo: 10 });
  const tabletCookie = await pairTablet(dresser);
  // it is looked up in the background, and what a test compares must not change by itself
  await dresser.until(({ trips }) => trips.every(trip => trip.weather));
  return { photoId, tabletCookie };
}

/** A connection that is told of every change, the way an open screen holds one. */
async function listenForChanges(dresser: Dresser) {
  const connection = new AbortController();
  const answer = await fetch(`${dresser.url}/api/events`, {
    headers: { cookie: dresser.cookie },
    signal: connection.signal,
  });
  return { answer, close: () => connection.abort() };
}

test('tells Docker it is healthy, runs without rights, and writes only to its own folder', async ({
  dresser,
}) => {
  await test.step('healthy', async () => {
    const health = () => docker('inspect', '-f', '{{.State.Health.Status}}', dresser.name);
    await expect.poll(health, { timeout: 15_000 }).toBe('healthy');
    const answer = await dresser.get('/healthz');
    expect(await answer.json()).toEqual({ ok: true });
  });

  await test.step('without rights', async () => {
    expect(await docker('exec', dresser.name, 'id', '-u')).toBe('1000');
    const capabilities = await docker(
      'exec',
      dresser.name,
      'sh',
      '-c',
      'grep CapEff /proc/1/status',
    );
    expect(capabilities).toMatch(/0{16}$/);
  });

  await test.step('writes only to its own folder', async () => {
    const write = docker('exec', dresser.name, 'touch', '/app/x');
    await expect(write).rejects.toThrow(/read-only/i);
  });
});

test('the image says nothing secret about how it was built', async () => {
  const history = await docker('history', '--no-trunc', '--format', '{{.CreatedBy}}', IMAGE);

  expect(history).not.toMatch(/sk-ant|password|secret|api[_-]?key/i);
});

test('the sign-in link names the port outside the container, and signs in once', async ({
  dresser,
}) => {
  const { port, hostname } = new URL(dresser.url);
  const output = await docker(
    'exec',
    '-e',
    `DRESSER_PORT=${port}`,
    dresser.name,
    'node',
    'server/sign-in.ts',
  );
  const link = /https?:\S+/.exec(output)![0];
  expect(new URL(link).port).toBe(port);
  const openLink = async () => {
    const answer = await fetch(link.replace('localhost', hostname), { redirect: 'manual' });
    return answer.headers.getSetCookie();
  };

  const cookie = (await openLink()).map(header => header.split(';')[0]).join('; ');
  expect(cookie).toContain('session_token');
  expect((await dresser.get('/api/state', { cookie })).status).toBe(200);

  expect((await openLink()).join(), 'a second time').not.toContain('session_token=');
});

test('stops quickly and cleanly while a browser is connected', async ({ dresser }) => {
  const { answer, close } = await listenForChanges(dresser);
  expect(answer.headers.get('content-type')).toContain('text/event-stream');

  const begin = Date.now();
  await dresser.stop();

  expect(Date.now() - begin, 'milliseconds to stop').toBeLessThan(6000);
  const end = await docker(
    'inspect',
    '-f',
    '{{.State.ExitCode}} {{.State.OOMKilled}}',
    dresser.name,
  );
  expect(end).toBe('0 false');
  close();
});

test('a restart and an update keep everything', async ({ dresser }) => {
  test.slow();
  const { photoId, tabletCookie } = await furnish(dresser);
  const before = await dresser.state();
  const secrets = await dresser.call('GET', '/api/secrets');
  expect(outingsIn(before)).toHaveLength(2);

  await dresser.restart();
  expectSame(before, await dresser.state());

  await dresser.replace();
  expectSame(before, await dresser.state());
  expect(await dresser.call('GET', '/api/secrets')).toEqual(secrets);

  const forTablet = await dresser.get('/api/state', { cookie: tabletCookie });
  expect(forTablet.status, 'the tablet is still paired').toBe(200);
  const photo = await dresser.get(`/media/${photoId}?w=320`, { cookie: dresser.cookie });
  expect(photo.status).toBe(200);
  expect((await photo.arrayBuffer()).byteLength).toBeGreaterThan(1000);
});

test('a container that is killed in the middle loses nothing that was confirmed', async ({
  dresser,
}) => {
  test.slow();
  for (let change = 1; change <= 5; change++) {
    await nameWhiteTee(dresser, `Change ${change}`);
  }

  await docker('kill', dresser.name);
  await docker('start', dresser.name);
  await dresser.waitUntilReady();

  expect((await dresser.item(whiteTee)).name).toBe('Change 5');
});

test('a backup restores on a new server, and a damaged one changes nothing', async ({
  dresser,
}) => {
  test.slow();
  const { photoId } = await furnish(dresser);
  const before = await dresser.state();
  const restore = (to: Dresser, backup: Buffer) => {
    const form = new FormData();
    const file = new Blob([new Uint8Array(backup)], { type: 'application/zip' });
    form.set('file', file, 'dresser.zip');
    return to.call('POST', '/api/restore', form);
  };

  const zip = await test.step('it is a zip without secrets', async () => {
    const answer = await dresser.get('/api/export', { cookie: dresser.cookie });
    expect(answer.status).toBe(200);
    const fileName = answer.headers.get('content-disposition');
    expect(fileName).toMatch(/dresser-\d{4}-\d\d-\d\d\.zip/);
    const zip = Buffer.from(await answer.arrayBuffer());
    expect(zip.includes(Buffer.from('kept-secret'))).toBe(false);
    return zip;
  });

  const newServer = await new Dresser().start();
  try {
    await newServer.signInAsOwner();

    await restore(newServer, zip);
    const restored = await newServer.state();
    await test.step('it brings everything back', async () => {
      expectSame(before, restored, HISTORY);
      const photo = await newServer.get(`/media/${photoId}`, { cookie: newServer.cookie });
      expect(photo.status).toBe(200);
    });

    await test.step('a damaged one is refused and changes nothing', async () => {
      const middle = Math.floor(zip.length / 2);
      const withHole = Buffer.from(zip).fill(0, middle, middle + 400);
      const cutShort = zip.subarray(0, zip.length - 300);
      const noise = randomBytes(5000);
      for (const damaged of [withHole, cutShort, noise]) {
        await expect(restore(newServer, damaged)).rejects.toMatchObject({
          status: expect.any(Number),
        });
      }
      expectSame(restored, await newServer.state());
    });
  } finally {
    await newServer.remove();
  }
});

test('copies itself every day into the data folder', async ({ dresser }) => {
  const listCopies = () => docker('exec', dresser.name, 'ls', '/data/backups').catch(() => '');

  await expect.poll(listCopies, { timeout: 40_000 }).toMatch(/dresser-\d{4}-\d\d-\d\d\.db/);
});

test('only the list decides who comes in, also for those who are in already', async ({
  dresser,
}) => {
  await expect(dresser.signIn(BEN)).rejects.toThrow(NOT_ON_THE_LIST);

  dresser.options.env = { ALLOWED_EMAILS: `${BEN}, zoe@example.com` };
  await dresser.replace();
  const bensCookie = await dresser.signIn(BEN);
  expect((await dresser.state(bensCookie)).items).toEqual([]);

  dresser.options.env = {};
  await dresser.replace();
  await expect(dresser.state(bensCookie)).rejects.toMatchObject(SIGNED_OUT);
  await expect(dresser.signIn(BEN)).rejects.toThrow(NOT_ON_THE_LIST);
});

test('another OWNER_EMAIL takes the wardrobe over, and the one before is out', async ({
  dresser,
}) => {
  const itemCount = (await dresser.state()).items.length;
  expect(itemCount).toBeGreaterThan(20);

  dresser.options.env = { OWNER_EMAIL: 'new@example.com' };
  await dresser.replace();

  await expect(dresser.state()).rejects.toMatchObject(SIGNED_OUT);
  const newCookie = await dresser.signIn('new@example.com');
  expect((await dresser.state(newCookie)).items).toHaveLength(itemCount);
});

test('nobody gets in without signing in, a foreign page cannot write, and a tablet can only do its part', async ({
  dresser,
}) => {
  const { photoId, tabletCookie } = await furnish(dresser);
  const renameItem = (headers: Record<string, string>) =>
    fetch(`${dresser.url}/api/items/${whiteTee}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ name: 'x' }),
    });

  await test.step('nobody gets in without signing in', async () => {
    const PRIVATE = [
      '/api/state',
      '/api/events',
      '/api/export',
      '/api/secrets',
      '/api/system',
      '/%61pi/state',
      `/media/${photoId}`,
    ];
    for (const path of PRIVATE) {
      expect((await dresser.get(path)).status, path).toBe(401);
    }
  });

  await test.step('a foreign page cannot write', async () => {
    const answer = await renameItem({ cookie: dresser.cookie });
    expect(answer.status, 'without our header').toBe(403);
  });

  await test.step('a tablet can only do its part', async () => {
    const answer = await renameItem({ cookie: tabletCookie, 'x-dresser': '1' });
    expect(answer.status, 'a tablet changing an item').toBe(403);
    for (const path of ['/api/secrets', '/api/export', '/api/system']) {
      const refused = await dresser.get(path, { cookie: tabletCookie });
      expect(refused.status, `tablet ${path}`).toBe(403);
    }

    const state = await dresser.get('/api/state', { cookie: tabletCookie });
    expect(await state.text()).not.toMatch(/kept-secret/);
    await dresser.call('POST', '/api/piece', { id: indigoJeans, to: 'worn' }, tabletCookie);
  });

  await test.step('no address leads to a file of the server', async () => {
    const CLIMBING_OUT = [
      '/..%2f..%2fdata/dresser.db',
      '/assets/..%2f..%2fpackage.json',
      '/media/..%2fdresser.db',
      '/.env',
      '/package.json',
    ];
    for (const path of CLIMBING_OUT) {
      const answer = await dresser.get(path, { cookie: dresser.cookie });
      const isFile = /better-sqlite3|SQLite format/.test(await answer.text());
      expect(isFile, path).toBe(false);
    }
  });

  await test.step('the page tells browsers to be strict', async () => {
    const { headers } = await dresser.get('/');
    expect(headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(headers.get('x-content-type-options')).toBe('nosniff');
    expect(headers.get('access-control-allow-origin')).toBeNull();
  });
});

test('guessing pairing codes is slowed down', async ({ dresser }) => {
  const guess = async (code: string) => {
    try {
      await dresser.call('POST', '/api/tablets/pair', { code }, 'x=1');
      return 200;
    } catch (error) {
      return (error as { status: number }).status;
    }
  };

  const answers: number[] = [];
  for (let attempt = 0; attempt < 12; attempt++) {
    answers.push(await guess(`00000${attempt % 10}`));
  }

  expect(answers[0]).toBe(403);
  expect(answers.at(-1)).toBe(429);
  const { items } = await dresser.state();
  expect(items.length, 'the owner is not locked out').toBeGreaterThan(0);
});

test('every change is announced to the other devices, and Undo takes it back', async ({
  dresser,
}) => {
  const { answer, close } = await listenForChanges(dresser);
  let announced = '';
  const readAnnouncements = async () => {
    const decoder = new TextDecoder();
    for await (const part of answer.body!) {
      announced += decoder.decode(part);
    }
  };
  readAnnouncements().catch(() => {
    // closed at the end of the test
  });
  const before = await dresser.state();

  const change = await nameWhiteTee(dresser, 'New name');
  await expect.poll(() => announced).toContain(`data: ${change.rev}`);

  await dresser.call('POST', `/api/undo/${change.undo}`);
  expect((await dresser.state()).items).toEqual(before.items);
  close();
});

test('a whole day: two outfits, one tap per piece, and a wash that finishes by the clock', async ({
  dresser,
}) => {
  const wear = (ids: string[]) => dresser.call('POST', '/api/wear', { ids, occ: 'smartcasual' });
  const comeHome = () => dresser.call('POST', '/api/return', {});
  const before = await dresser.item(blackTee);

  await test.step('two outfits', async () => {
    await wear([blackTee, indigoJeans, trainers]);
    await wear([rollNeck, indigoJeans]);
    const styles = outingsIn(await dresser.state()).map(outing => outing.occ);
    expect(styles).toEqual(['smartcasual', 'smartcasual']);
  });

  await test.step('one tap per piece', async () => {
    await dresser.call('POST', '/api/piece', { id: blackTee, to: 'washing' });
    expect(await dresser.item(blackTee)).toMatchObject({
      status: 'washing',
      total: before.total + 1,
    });
    await dresser.call('POST', '/api/piece', { id: indigoJeans, to: 'again' });
    expect((await dresser.state()).again).toEqual([indigoJeans]);
    await comeHome();
    expect((await dresser.state()).wearing).toBeNull();
  });

  await test.step('a wash that finishes by the clock', async () => {
    const minutesUntilDry = ((dryHours(await dresser.item(blackTee)) + 3) * HOUR) / MINUTE;
    await dresser.call('POST', '/api/laundry/basket', { ids: [blackTee], on: true });
    await dresser.call('POST', '/api/laundry/start', {
      ids: [blackTee],
      // the server takes no more than a day
      minutesAgo: Math.min(DAY / MINUTE, minutesUntilDry),
    });
    const state = await dresser.state();
    const { k: place } = where(itemIn(state, blackTee), state.now, state.settings);
    expect(place).toBe('ready');
  });

  await test.step('worn again it starts at nought', async () => {
    await wear([blackTee]);
    await comeHome();
    const tee = await dresser.item(blackTee);
    expect(tee, 'starts at nought after the wash').toMatchObject({ wears: 1 });
  });
});

test('keys are encrypted on disk and nothing private is in the log', async ({ dresser }) => {
  const PASSWORD = 'sk-ant-very-secret';
  const mailbox = { host: 'imap.example.com', port: 993, user: 'sam@example.com', pass: PASSWORD };
  await dresser.call('PUT', '/api/mail', mailbox).catch(() => null);

  expect(await dresser.logs()).not.toMatch(
    /sk-ant-very-secret|session_token|magic-link\/verify\?token/,
  );
  const secrets = await dresser.call('GET', '/api/secrets');
  expect(JSON.stringify(secrets)).not.toContain('very-secret');
  // grep fails when it finds nothing
  const search = docker('exec', dresser.name, 'grep', '-rl', PASSWORD, '/data');
  await expect(search).rejects.toThrow();
});

test.describe('a server with little memory', () => {
  test.use({ begin: 'empty', args: ['--memory', '450m', '--memory-swap', '450m'] });

  test('still adds a photo: the simple background removal takes over and the original stays', async ({
    dresser,
  }) => {
    test.slow();
    const photoId = await uploadPhoto(dresser);
    const { data: added } = await dresser.change('POST', '/api/drafts', {
      photos: { front: photoId },
    });

    const draft = await dresser.until(
      ({ drafts }) => drafts.find(({ id, state }) => id === added.id && state !== 'working'),
      80_000,
    );
    expect(draft.state).toBe('ready');

    const { data: item } = await dresser.change('POST', `/api/drafts/${added.id}/accept`, {
      item: { type: 'tee', name: 'Kept' },
    });
    expect(item.photos.front).toBe(photoId);
    const photo = await dresser.get(`/media/${photoId}`, { cookie: dresser.cookie });
    expect(photo.status).toBe(200);
  });
});
