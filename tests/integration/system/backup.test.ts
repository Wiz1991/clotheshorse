// One zip holds everything of one person, and brings it back whole on another server. Beside it, a copy of the database every night.

import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ZipArchive } from 'archiver';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as yauzl from 'yauzl';
import type { MediaRow } from '../../../server/core/media.ts';
import { as } from '../../../server/core/user.ts';
import { addMemory, listMemories } from '../../../server/modules/assistant/memory.ts';
import { nightly } from '../../../server/modules/system/backup/database-copies.ts';
import { csv } from '../../../server/modules/system/backup/items-csv.ts';
import type { State } from '../../../shared/types.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { CLOTHES } from '../../fixtures/nothing-on.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

const MB = 2 ** 20;

let dresser: TestDresser;
beforeEach(async () => {
  dresser = await startDresser({ modules: ['system'] });
});
afterEach(() => dresser.close());

/** Leaves the server for a new, empty one. */
const moveToAnotherServer = async () => {
  await dresser.close();
  dresser = await startDresser({ modules: ['system'] });
};

/** `isStored`: put in as it is, the way pictures are. */
type ZipEntry = [name: string, content: string | Buffer, isStored?: boolean];
/** The contents of dresser.json, as far as the tests change them. */
interface BackupData {
  version: number;
  settings: Record<string, unknown>;
  dryer?: unknown;
  docs: {
    item: Record<string, unknown>[];
    outfit?: unknown[];
    trip?: unknown[];
    flatlay?: unknown[];
  };
  spend?: unknown;
  skips?: unknown;
  memories?: unknown;
  media: { bytes: number }[];
}

const zipOf = async (...entries: ZipEntry[]) => {
  const zip = new ZipArchive({});
  const parts: Buffer[] = [];
  zip.on('data', part => parts.push(part));
  const ended = new Promise(resolve => zip.on('end', resolve));
  for (const [name, content, store] of entries) {
    zip.append(content, { name, store } as Parameters<typeof zip.append>[1]);
  }
  await zip.finalize();
  await ended;
  return Buffer.concat(parts);
};

const unzip = async (zip: Buffer) => {
  const files = new Map<string, Buffer>();
  const opened = await yauzl.fromBufferPromise(zip, { lazyEntries: true });
  for await (const entry of opened.eachEntry()) {
    const parts: Buffer[] = [];
    for await (const part of await opened.openReadStreamPromise(entry)) {
      parts.push(part as Buffer);
    }
    files.set(entry.fileName, Buffer.concat(parts));
  }
  return files;
};

/** An answer as bytes, which a zip and a picture need. */
const download = async (url: string) => {
  const response = await dresser.server.app.inject({
    url,
    headers: { 'x-dresser': '1', cookie: dresser.cookie },
  });
  return { status: response.statusCode, headers: response.headers, bytes: response.rawPayload };
};
const exportBackup = async () => (await download('/api/export')).bytes;
const restore = (zip: Buffer) =>
  dresser.upload('/api/restore', [{ name: 'dresser.zip', type: 'application/zip', data: zip }]);
const filesIn = (folder: string) => {
  const path = join(dresser.dir, folder);
  return existsSync(path) ? readdirSync(path) : [];
};

/** A wardrobe with a real picture, history, keys and private addresses. Gives the picture. */
const furnish = async (): Promise<MediaRow> => {
  const { media, secrets, store } = dresser.server;
  await dresser.post('/api/sample');
  const photo = await sharp({
    create: { width: 900, height: 1100, channels: 3, background: '#26304f' },
  })
    .jpeg()
    .toBuffer();
  const picture = await media.save(photo, 'front');
  await dresser.patch(`/api/items/${CLOTHES.navyJumper}`, {
    photos: { front: picture.id },
    notes: '=HYPERLINK("http://x")',
  });
  await dresser.post('/api/wear', { ids: [CLOTHES.navyJumper, CLOTHES.indigoJeans] });
  await dresser.post('/api/return', {});
  await dresser.patch('/api/settings', {
    name: 'Sam',
    calendars: ['https://cal.example/private-abc/basic.ics'],
    ntfy: 'https://ntfy.sh/my-secret-topic',
  });
  secrets.set('mail', JSON.stringify({ user: 'sam', pass: 'gem-secret-value-1' }));
  store.change(() => store.setKv('skips', { 's6,s16': [1, 2] }));
  addMemory(dresser.server, 'Hates ironing');
  store.firstTime('mail:order-1');
  return picture;
};

describe('a backup', () => {
  let picture: MediaRow;
  beforeEach(async () => {
    picture = await furnish();
  });

  it('is a zip with the date in its name', async () => {
    const { status, headers } = await download('/api/export');

    expect(status).toBe(200);
    expect(headers['content-type']).toBe('application/zip');
    expect(headers['content-disposition']).toMatch(/dresser-\d{4}-\d\d-\d\d\.zip/);
  });

  it('holds everything but the secrets', async () => {
    const files = await unzip(await exportBackup());

    expect([...files.keys()].sort()).toEqual(
      ['README.txt', 'dresser.json', 'items.csv', `pictures/${picture.id}.jpg`].sort(),
    );
    const data = files.get('dresser.json')!.toString();
    for (const secret of ['private-abc', 'secret-topic', 'gem-secret', 'secret:mail', 'password']) {
      expect(data).not.toContain(secret);
    }
  });

  describe('restored on another server', () => {
    let before: State;
    let backup: Buffer;
    let oldCookie: string;
    beforeEach(async () => {
      before = await dresser.state();
      backup = await exportBackup();
      oldCookie = dresser.cookie;
      await moveToAnotherServer();
      await dresser.patch('/api/settings', { ntfy: 'https://ntfy.sh/kept-here' });
      await dresser.post('/api/items', { name: 'Only here', type: 'tee' });
    });

    it('brings back all the clothes and their history, in place of what was there', async () => {
      const answer = await restore(backup);

      expect(answer.body).toMatchObject({
        ok: true,
        data: { items: before.items.length, pictures: 1, logs: 1 },
      });
      const after = await dresser.state();
      const byId = ({ items }: State) => Object.fromEntries(items.map(item => [item.id, item]));
      expect(byId(after)).toEqual(byId(before));
      expect(after.log).toEqual(before.log);
      expect(dresser.server.store.firstTime('mail:order-1'), 'an order is not read twice').toBe(
        false,
      );
    });

    it('brings back what the assistant remembers', async () => {
      await restore(backup);

      const memories = as('owner', () => listMemories(dresser.server));
      expect(memories.map(memory => memory.text)).toEqual(['Hates ironing']);
    });

    it('brings back saved outfits, and which ones were passed over', async () => {
      await restore(backup);

      const after = await dresser.state();
      expect(after.outfits.length).toBeGreaterThan(0);
      expect(after.outfits).toEqual(before.outfits);
      expect(after.skips).toEqual({ 's6,s16': [1, 2] });
    });

    it('brings back the settings, but keeps the private addresses of this server', async () => {
      await restore(backup);

      expect((await dresser.state()).settings).toMatchObject({
        name: 'Sam',
        ntfy: 'https://ntfy.sh/kept-here',
        calendars: [],
      });
    });

    it('brings back the pictures, byte for byte', async () => {
      await restore(backup);

      const { status, bytes } = await download(`/media/${picture.id}`);
      expect(status).toBe(200);
      const original = (await unzip(backup)).get(`pictures/${picture.id}.jpg`)!;
      expect(bytes.equals(original)).toBe(true);
    });

    it('keeps a copy from before, and leaves nothing else behind', async () => {
      await restore(backup);

      const copies = filesIn('backups').filter(name => name.startsWith('before-restore-'));
      expect(copies).toHaveLength(1);
      expect(filesIn('restore-tmp')).toEqual([]);
    });

    it('needs a sign-in of its own', () => {
      expect(dresser.cookie).not.toBe(oldCookie);
    });
  });
});

/** A good backup, taken apart so that a test can put it together in another way. */
interface TakenApart {
  zip: Buffer;
  /** The text of dresser.json. */
  json: string;
  pictureName: string;
  picture: Buffer;
}
const takeApart = async (zip: Buffer): Promise<TakenApart> => {
  const files = await unzip(zip);
  const [pictureName, picture] = [...files].find(([name]) => name.startsWith('pictures/'))!;
  return { zip, json: files.get('dresser.json')!.toString(), pictureName, picture };
};
const edited = (json: string, edit: (data: BackupData) => void) => {
  const data: BackupData = JSON.parse(json);
  edit(data);
  return JSON.stringify(data);
};
const withData = ({ json, pictureName, picture }: TakenApart, edit: (data: BackupData) => void) =>
  zipOf(['dresser.json', edited(json, edit)], [pictureName, picture, true]);

describe('a backup of an earlier version', () => {
  const DRYER = {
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

  let itemCount: number;
  let restored: State;
  beforeEach(async () => {
    await furnish();
    const backup = await takeApart(await exportBackup());
    const oldBackup = await withData(backup, data => {
      delete data.docs.outfit;
      delete data.skips;
      delete data.memories;
      delete data.settings.washDays;
      data.settings.washDay = 6;
      data.dryer = DRYER;
      data.spend = [{ at: 1, what: 'label', usd: 0.04 }];
      data.docs.flatlay = [
        {
          id: 'f1',
          itemId: CLOTHES.navyJumper,
          state: 'failed',
          candidates: [],
          created: 1,
          cost: 0.03,
        },
      ];
      itemCount = data.docs.item.length;
      data.docs.item.push({ ...data.docs.item[0], id: 'sock1', type: 'socks', photos: {} });
    });

    const answer = await restore(oldBackup);

    expect(answer.status).toBe(200);
    restored = await dresser.state();
  });

  it('has its one wash day taken over', () => {
    expect(restored.settings.washDays).toEqual([6]);
  });

  it('comes back without what was spent, which is not counted any more', () => {
    const flatLay = dresser.server.store.all('flatlay').find(({ id }) => id === 'f1');

    expect(flatLay).toBeDefined();
    expect(flatLay).not.toHaveProperty('cost');
  });

  it('comes back without the socks, which are not kept', () => {
    expect(restored.items).toHaveLength(itemCount);
  });

  it('comes back without outfits, which it did not have yet', () => {
    expect(restored.outfits).toEqual([]);
  });

  it('leaves what the assistant remembers as it is', () => {
    const memories = as('owner', () => listMemories(dresser.server));

    expect(memories.map(memory => memory.text)).toEqual(['Hates ironing']);
  });

  it('brings back both machines', () => {
    expect(restored.dryer).toMatchObject({ model: 'T 1' });
    expect(restored.settings.dries).toContainEqual(
      expect.objectContaining({ name: 'Cupboard Dry', kg: 7 }),
    );
    expect(restored.machine!.sample).toBe(true);
  });
});

describe('a zip that is not a good backup', () => {
  /** A path that climbs out of the folder. The name has the same length, so the bytes of a finished zip can be patched. */
  const climbingOut = async ({ json }: TakenApart) => {
    const zip = await zipOf(['dresser.json', json], ['pictures/xxxx.sh', 'boom']);
    const patched = zip.toString('latin1').replaceAll('pictures/xxxx.sh', '../../../../a.sh');
    return Buffer.from(patched, 'latin1');
  };
  const withFlippedByte = ({ zip, picture }: TakenApart) => {
    const torn = Buffer.from(zip);
    torn[zip.indexOf(picture) + 700] ^= 0xff;
    return torn;
  };

  const BAD_ZIPS: [string, RegExp, (good: TakenApart) => Buffer | Promise<Buffer>][] = [
    ['is not a zip', /not a zip/, () => Buffer.from('hello')],
    ['is cut short', /not a zip|damaged/, ({ zip }) => zip.subarray(0, zip.length - 300)],
    ['has a path that climbs out', /changed by something else|did not put there/, climbingOut],
    [
      'holds files of a stranger',
      /did not put there/,
      ({ json }) => zipOf(['dresser.json', json], ['run.sh', 'x']),
    ],
    ['has no data', /not a Komoda backup/, () => zipOf(['items.csv', 'x'])],
    [
      'is a bomb',
      /far too large/,
      ({ json }) => zipOf(['dresser.json', json], ['items.csv', Buffer.alloc(40 * MB)]),
    ],
    [
      'has a picture that is a bomb',
      /far too large/,
      ({ json }) =>
        zipOf(['dresser.json', json], ['pictures/mabcdefgh.png', Buffer.alloc(20 * MB)]),
    ],
    ['has a flipped byte', /damaged/, withFlippedByte],
    ['has data that is not JSON', /cannot be read/, () => zipOf(['dresser.json', '{"format":'])],
    [
      'is from a newer version',
      /newer version/,
      good =>
        withData(good, data => {
          data.version = 2;
        }),
    ],
    [
      'has a link that is a script',
      /clothes in this backup do not look right/,
      good =>
        withData(good, data => {
          data.docs.item[0].url = 'javascript:alert(1)';
        }),
    ],
    [
      'has a trip that is nowhere on earth',
      /in this backup do not look right/,
      good =>
        withData(good, data => {
          data.docs.trip = [
            { id: 't1', place: 'Lisbon', from: 1, days: 1, acts: [], packed: [], lat: 'north' },
          ];
        }),
    ],
    ['misses a picture', /missing/, ({ json }) => zipOf(['dresser.json', json])],
    [
      'has another picture in place of its own',
      /damaged/,
      ({ json, pictureName }) => {
        const data = edited(json, ({ media }) => {
          media[0].bytes = 4;
        });
        return zipOf(['dresser.json', data], [pictureName, 'text', true]);
      },
    ],
    [
      'has a picture that its data does not know',
      /does not mention/,
      ({ json, pictureName, picture }) =>
        zipOf(
          ['dresser.json', json],
          [pictureName, picture, true],
          ['pictures/mzzzzzzzz.jpg', picture, true],
        ),
    ],
  ];

  it.each(BAD_ZIPS)('is refused and changes nothing when it %s', async (_what, reason, spoil) => {
    await furnish();
    const badZip = await spoil(await takeApart(await exportBackup()));
    const stateNow = async () => ({ ...(await dresser.state()), now: 0 });
    const before = await stateNow();
    expect(before.settings.name).toBe('Sam');

    const answer = await restore(badZip);

    expect(answer.status).toBe(400);
    expect(answer.body.error).toMatch(reason);
    expect(answer.body.error).toMatch(/Nothing was changed/);
    expect(await stateNow()).toEqual(before);
    expect(filesIn('backups')).toEqual([]);
  });
});

describe('nightly copies of the database', () => {
  const atFour = (day: number) => new Date(2026, 5, day, 4).getTime();
  const makeCopies = async (firstDay: number, lastDay: number) => {
    for (let day = firstDay; day <= lastDay; day++) {
      await nightly(dresser.server, atFour(day));
    }
  };

  it('are kept for seven nights, one for each', async () => {
    await makeCopies(1, 9);
    await nightly(dresser.server, atFour(9));

    const lastSeven = [3, 4, 5, 6, 7, 8, 9].map(day => `dresser-2026-06-0${day}.db`);
    expect(filesIn('backups').sort()).toEqual(lastSeven);
  });

  it('are not made before three', async () => {
    await makeCopies(1, 9);
    const before = filesIn('backups').sort();

    await nightly(dresser.server, new Date(2026, 5, 10, 1).getTime());

    expect(before).toHaveLength(7);
    expect(filesIn('backups').sort()).toEqual(before);
  });

  it('leave files of somebody else alone', async () => {
    await makeCopies(1, 9);
    writeFileSync(join(dresser.dir, 'backups', 'mine.txt'), 'x');

    await nightly(dresser.server, atFour(11));

    expect(filesIn('backups')).toContain('mine.txt');
  });

  it('are not mentioned in the app', async () => {
    await makeCopies(1, 1);

    expect((await dresser.get('/api/system')).body.data.backups).toBeUndefined();
  });
});

describe('the spreadsheet', () => {
  it('cannot run a formula, and keeps quotes and commas inside a cell', () => {
    const sheet = csv([anItem({ name: '=1+1', brand: 'A "B", C', notes: '-x', comp: [] })]);

    expect(sheet).toContain("'=1+1");
    expect(sheet).toContain('"A ""B"", C"');
    expect(sheet).toContain("'-x");
  });
});
