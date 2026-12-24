// Files of an earlier version, or from before there was a bucket, go to where they belong while the app is in use.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Media } from '../../../server/core/media.ts';
import { pace } from '../../../server/storage/s3-connection.ts';
import { aFolder, aPicture, filesIn, startBucket, startStorage } from '../../fixtures/storage.ts';

const PICTURE_IDS = Array.from({ length: 6 }, (_, number) => `mold${number}abcdef`);
const pictureKey = (id: string) => `u/owner/media/${id}.jpg`;
/** Where the files of version 1 belong today. */
const MOVED = [
  'backups/dresser-2026-12-01.db',
  'u/owner/files/inbox/fabc.pdf',
  'u/owner/files/manual.pdf',
  ...PICTURE_IDS.map(pictureKey),
];
/** What was put there by hand, or belongs to the server itself. */
const STAYS = ['backups/mine.txt', 'dresser.db', 'media/notes.txt', 'secret.key'];
/** Nine files that move and the small sizes of six pictures, which are made again instead. */
const NOT_MOVED_YET = STAYS.length + MOVED.length + PICTURE_IDS.length;

/** A data folder as version 1 left it. */
async function anOldFolder() {
  const dir = aFolder();
  const write = (path: string, content: Buffer | string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  };
  const pictures: { id: string; content: Buffer }[] = [];
  for (const [number, id] of PICTURE_IDS.entries()) {
    const content = await aPicture(`#${number}${number}4455`);
    pictures.push({ id, content });
    write(`media/${id.slice(1, 3)}/${id}.jpg`, content);
    write(`media/sized/${id}-320.webp`, 'small');
  }
  write('media/inbox/fabc.pdf', '%PDF-1');
  write('machine/manual.pdf', '%PDF-2');
  write('backups/dresser-2026-12-01.db', 'copy');
  write('backups/mine.txt', 'by hand');
  write('media/notes.txt', 'by hand');
  write('dresser.db', 'live');
  write('secret.key', 'key');
  return { dir, pictures };
}
type OldFolder = Awaited<ReturnType<typeof anOldFolder>>;

/** Starts Dresser on an old folder, with its pictures in the database. */
async function startOn(old: OldFolder, env?: Record<string, string>) {
  const storage = await startStorage({ env, dir: old.dir });
  for (const [created, { id, content }] of old.pictures.entries()) {
    const row = { id, kind: 'front', mime: 'image/jpeg', w: 900, h: 1100, created };
    storage.media.add({ ...row, bytes: content.length });
  }
  return storage;
}
async function startWithBucket() {
  const bucket = await startBucket();
  const old = await anOldFolder();
  return { ...(await startOn(old, bucket.env)), bucket, old };
}

async function expectEveryPicture(media: Media, { pictures }: OldFolder) {
  await Promise.all(
    pictures.map(async ({ id, content }) => {
      expect((await media.read(id)).equals(content), id).toBe(true);
    }),
  );
}
const smallBytes = async (media: Media, id: string) => (await media.show(id, 320).load()).bytes;

describe('files of an earlier version, with a bucket', () => {
  it('can all be seen before they move', async () => {
    const { files, media, bucket, old } = await startWithBucket();

    expect(files.left).toBe(9);
    expect(files.total).toBe(9);
    await expectEveryPicture(media, old);
    expect(bucket.objects.size).toBe(0);
    expect(await files.list('u/owner/')).toHaveLength(8);
    expect(await smallBytes(media, PICTURE_IDS[0])).toBeGreaterThan(20);
  });

  it('can be seen all the time while they move', async () => {
    const { files, media, log, old } = await startWithBucket();

    const moving = files.run(log);
    for (let round = 0; round < 5; round++) {
      await expectEveryPicture(media, old);
    }
    await moving;

    await expectEveryPicture(media, old);
  });

  it('end up in the bucket, and only then leave the disk', async () => {
    const { files, log, bucket, dir } = await startWithBucket();

    await files.run(log);

    expect(files.left).toBe(0);
    expect(files.done).toBe(9);
    expect(files.error).toBeUndefined();
    expect([...bucket.objects.keys()].sort()).toEqual(MOVED);
    expect(bucket.objects.get('u/owner/files/manual.pdf')!.type).toBe('application/pdf');
    expect(filesIn(dir)).toEqual(STAYS);
    expect(existsSync(join(dir, 'media', 'ol')), 'an empty folder').toBe(false);
  });

  it('are done with after that', async () => {
    const { files } = await startWithBucket();
    await files.run();

    await files.run();

    expect(files.total).toBe(0);
  });

  it('leave no copy behind when they are deleted while they move', async () => {
    const { files, media, bucket, dir } = await startWithBucket();

    const moving = files.run();
    await Promise.all(PICTURE_IDS.map(id => media.remove(id)));
    await moving;

    const withoutPictures = MOVED.filter(key => !key.includes('/media/'));
    expect([...bucket.objects.keys()].sort()).toEqual(withoutPictures);
    expect(filesIn(dir)).toEqual(STAYS);
  });
});

describe('files of an earlier version, without a bucket', () => {
  it('move into the folders of today', async () => {
    const old = await anOldFolder();
    const { files, media } = await startOn(old);

    await files.run();

    expect(filesIn(old.dir)).toEqual([...MOVED, ...STAYS].sort());
    const { id, content } = old.pictures[3];
    expect((await media.read(id)).equals(content)).toBe(true);
  });

  it('move on to a bucket that comes later', async () => {
    const old = await anOldFolder();
    const before = await startOn(old);
    await before.files.run();
    await before.media.show(PICTURE_IDS[3], 160).load();
    // a small size is kept after it was shown
    const hasSmallSize = () => filesIn(old.dir).some(path => path.startsWith('u/owner/sized/'));
    await expect.poll(hasSmallSize).toBe(true);
    writeFileSync(join(old.dir, 'dresser-before-users.db'), 'old');
    const bucket = await startBucket();

    const after = await startStorage({ env: bucket.env, dir: old.dir });
    await after.files.run();

    const expected = ['backups/before-users.db', ...MOVED].sort();
    expect([...bucket.objects.keys()].sort()).toEqual(expected);
    expect(filesIn(old.dir)).toEqual(STAYS);
  });
});

describe('when the bucket goes away while files move', () => {
  async function startAndFail() {
    const started = await startWithBucket();
    pace.by = 40;
    started.bucket.mode = 'error';
    await started.files.run(started.log);
    return started;
  }

  it('they stay on the disk, and Settings says why', async () => {
    const { files, media, old } = await startAndFail();

    expect(files.left).toBe(9);
    expect(files.error).toBe('The bucket does not answer. Try again later');
    expect(filesIn(old.dir)).toHaveLength(NOT_MOVED_YET);
    const { id, content } = old.pictures[0];
    expect(await media.read(id)).toHaveLength(content.length);
  });

  it('pictures are shown at once, also small ones', async () => {
    const { media, bucket } = await startAndFail();
    bucket.mode = 'slow';
    const start = Date.now();

    for (const id of PICTURE_IDS) {
      expect(await smallBytes(media, id)).toBeGreaterThan(20);
    }

    expect(Date.now() - start).toBeLessThan(1000);
  });

  it('it goes on after a restart, and brings back nothing that was replaced or deleted', async () => {
    const { bucket, old } = await startAndFail();
    pace.by = 1;
    bucket.mode = 'ok';
    const { files } = await startStorage({ env: bucket.env, dir: old.dir });
    await files.put('u/owner/files/manual.pdf', Buffer.from('newer'));
    await files.remove([pictureKey(PICTURE_IDS[0])]);

    await files.run();

    expect(files.left).toBe(0);
    expect(bucket.objects.get('u/owner/files/manual.pdf')!.body.toString()).toBe('newer');
    expect(bucket.objects.has(pictureKey(PICTURE_IDS[0]))).toBe(false);
    expect(filesIn(old.dir)).toEqual(STAYS);
  });
});

describe('a file that arrives damaged', () => {
  async function startAndDamage() {
    const started = await startWithBucket();
    started.bucket.mode = 'rot';
    await started.files.run(started.log);
    return started;
  }

  it('stays on the disk, and that is said once', async () => {
    const { files, media, loggedErrors, old } = await startAndDamage();

    expect(files.left).toBe(9);
    expect(files.error).toContain('did not arrive whole');
    expect(loggedErrors).toHaveLength(1);
    expect(filesIn(old.dir)).toHaveLength(NOT_MOVED_YET);
    const { id, content } = old.pictures[0];
    expect((await media.read(id)).equals(content)).toBe(true);
  });

  it('moves when the bucket works again', async () => {
    const { files, bucket } = await startAndDamage();
    bucket.mode = 'ok';

    await files.run();

    expect(files.left).toBe(0);
    expect(files.error).toBeUndefined();
  });
});
