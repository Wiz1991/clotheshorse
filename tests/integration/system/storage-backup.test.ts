// The backup of one person, and the nightly copies of the database, on the disk and in a bucket.
import { randomBytes } from 'node:crypto';
import { readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import Database from 'better-sqlite3';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { as, OWNER } from '../../../server/core/user.ts';
import {
  copies,
  nightly,
  openCopy,
} from '../../../server/modules/system/backup/database-copies.ts';
import { exportZip } from '../../../server/modules/system/backup/export.ts';
import { restoreZip } from '../../../server/modules/system/backup/restore.ts';
import type { FakeS3 } from '../../fakes/s3.ts';
import {
  ANN,
  aFolder,
  aPicture,
  filesIn,
  readAll,
  startBucket,
  startStorage,
  type TestStorage,
} from '../../fixtures/storage.ts';

const DAY = 864e5;
const PICTURES = 9;
/** A style the person described themselves. */
const OWN_WORDS = {
  at: 1,
  summary: '',
  likes: [],
  avoids: [],
  pieces: [],
  corrected: 'Navy and plain',
};

/** Noise does not compress, so a few of these are more than the export holds in memory. */
const aLargePicture = () =>
  sharp(randomBytes(1500 * 1500 * 3), { raw: { width: 1500, height: 1500, channels: 3 } })
    .jpeg({ quality: 95 })
    .toBuffer();

describe.each(['disk', 'bucket'])('with files in the %s', kind => {
  async function start() {
    const bucket = kind === 'bucket' ? await startBucket({ page: 3 }) : undefined;
    return { ...(await startStorage({ env: bucket?.env })), bucket };
  }

  describe('a backup of one person', () => {
    /** The owner has nine large pictures, one mail that was read and half a dollar spent. Ann has a picture too. */
    async function startWithWardrobe() {
      const started = await start();
      const { media, store } = started;
      const ids: string[] = [];
      for (let number = 0; number < PICTURES; number++) {
        ids.push((await media.save(await aLargePicture(), 'front')).id);
      }
      store.firstTime('mail:1');
      store.spend('label', 0.5);
      store.setKv('finds:style', OWN_WORDS);
      store.setKv('finds:forgotten', { 'colour:burgundy': 5 });
      await as(ANN, async () => media.save(await aPicture(), 'front'));
      return { ...started, ids };
    }
    async function writeBackup({ dresser }: Pick<TestStorage, 'dresser'>) {
      const { zip } = await exportZip(dresser);
      const path = join(aFolder(), 'b.zip');
      writeFileSync(path, await readAll(zip));
      return path;
    }
    const picturesRead = (bucket: FakeS3) => bucket.calls.filter(call => call.op === 'GET').length;

    it('goes out a few pictures at a time, only as fast as it is read', async () => {
      const { dresser, bucket } = await startWithWardrobe();
      const readBefore = bucket ? picturesRead(bucket) : 0;

      const { zip } = await exportZip(dresser);

      if (bucket) {
        await new Promise(resolve => setTimeout(resolve, 700));
        expect(picturesRead(bucket) - readBefore, 'nobody reads yet').toBeLessThan(PICTURES);
      }
      const path = join(aFolder(), 'b.zip');
      writeFileSync(path, await readAll(zip));
      expect(filesIn(dirname(path))).toHaveLength(1);
    });

    it('comes back on another server for somebody else, whose neighbour keeps everything', async () => {
      const from = await startWithWardrobe();
      const backup = await writeBackup(from);
      const to = await start();
      const ofOwner = await to.media.save(await aPicture(), 'front');
      await as(ANN, async () => to.media.save(await aPicture(), 'front'));

      const restored = await as(ANN, () => restoreZip(to.dresser, backup));

      expect(restored).toMatchObject({ pictures: PICTURES });
      expect(restored.safety).toMatch(/^before-restore-/);
      await as(ANN, async () => {
        const ids = to.media.rows().map(row => row.id);
        expect(ids.sort()).toEqual([...from.ids].sort());
        const original = await as(OWNER, () => from.media.read(from.ids[0]));
        expect((await to.media.read(from.ids[0])).equals(original)).toBe(true);
        expect(to.store.firstTime('mail:1')).toBe(false);
        expect(to.store.spent(0)).toBe(0.5);
        expect(to.store.kv('finds:style')).toEqual(OWN_WORDS);
        expect(to.store.kv('finds:forgotten')).toEqual({ 'colour:burgundy': 5 });
      });
      expect(await as(OWNER, () => to.media.exists(ofOwner.id))).toBe(true);
    });

    it('does not count money twice when it is restored twice', async () => {
      const from = await startWithWardrobe();
      const backup = await writeBackup(from);
      const to = await start();
      await as(ANN, () => restoreZip(to.dresser, backup));

      await as(ANN, () => restoreZip(to.dresser, backup));

      expect(as(ANN, () => to.store.spent(0))).toBe(0.5);
    });

    it('is broken off, not quietly incomplete, when a picture is lost while it is made', async () => {
      const { dresser, files, ids } = await startWithWardrobe();

      const { zip } = await exportZip(dresser);
      zip.on('error', () => {});
      await files.remove(ids.map(id => `u/${OWNER}/media/${id}.jpg`));

      await expect(readAll(zip)).rejects.toThrow('gone');
    });
  });

  describe('the nightly copies', () => {
    const nightOfJune = (day: number) => new Date(2026, 5, day, 4).getTime();
    const copyNames = async ({ dresser }: Pick<TestStorage, 'dresser'>) =>
      (await copies(dresser)).map(copy => copy.name).sort();
    const leftInTempFolder = () =>
      readdirSync(tmpdir()).filter(name => name.startsWith(`dresser-tmp-${process.pid}-`));

    /** Ann has a picture, and one night has passed. `copy` is what was kept of it, in a file. */
    async function startAfterOneNight() {
      const started = await start();
      const picture = await as(ANN, async () => started.media.save(await aPicture(), 'front'));
      await nightly(started.dresser, nightOfJune(9));
      const opened = await openCopy(started.dresser, 'dresser-2026-06-09.db');
      const copy = join(aFolder(), 'copy.db');
      writeFileSync(copy, await readAll(opened!.stream));
      return { ...started, picture, pictureKey: `u/${ANN}/media/${picture.id}.jpg`, copy };
    }

    it('are kept for seven nights, one for each', async () => {
      const started = await start();

      for (const day of [1, 2, 3, 4, 5, 6, 7, 8, 9, 9]) {
        await nightly(started.dresser, nightOfJune(day));
      }

      const lastSeven = [3, 4, 5, 6, 7, 8, 9].map(day => `dresser-2026-06-0${day}.db`);
      expect(await copyNames(started)).toEqual(lastSeven);
      expect(leftInTempFolder()).toEqual([]);
    });

    it('hold everybody in one file', async () => {
      const { copy, picture } = await startAfterOneNight();

      const database = new Database(copy, { readonly: true });
      const rows = database.prepare('select user_id, id from media').all();
      database.close();

      expect(rows).toEqual([{ user_id: ANN, id: picture.id }]);
    });

    it.each(['../dresser.db', 'dresser-2020-01-01.db'])('do not open %s', async name => {
      const { dresser } = await startAfterOneNight();

      expect(await openCopy(dresser, name)).toBeNull();
    });

    it('from before a restore go after 30 days, with the pictures only they knew', async () => {
      const started = await startAfterOneNight();
      const { dresser, files, media, picture, pictureKey, copy } = started;
      await files.put('backups/before-restore-2026-06-09-abcde.db', { file: copy });
      as(ANN, () => media.forget(picture.id));

      await nightly(dresser, Date.now() + 29 * DAY);
      expect(await files.head(pictureKey)).not.toBeNull();

      await nightly(dresser, Date.now() + 31 * DAY);
      expect(await files.head(pictureKey)).toBeNull();
      expect((await copyNames(started)).filter(name => name.startsWith('before'))).toEqual([]);
      expect(leftInTempFolder()).toEqual([]);
    });
  });
});
