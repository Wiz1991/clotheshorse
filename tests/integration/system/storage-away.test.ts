// A bucket that is out of reach or refuses: a clear sentence, nothing half done, and it goes on by itself.
import { describe, expect, it } from 'vitest';
import { exportZip } from '../../../server/modules/system/backup/export.ts';
import { pace } from '../../../server/storage/s3-connection.ts';
import { isAway } from '../../../server/storage/storage.ts';
import { aPicture, startBucket, startStorage } from '../../fixtures/storage.ts';

async function start() {
  const bucket = await startBucket();
  return { ...(await startStorage({ env: bucket.env })), bucket };
}
async function startWithPicture() {
  const started = await start();
  const picture = await started.media.save(await aPicture(), 'front');
  return { ...started, picture };
}
const idsOf = (rows: { id: string }[]) => rows.map(row => row.id);

describe('while the bucket is away', () => {
  it.each(['error', 'slow', 'gone'] as const)(
    'a new picture is refused with a clear sentence (%s)',
    async mode => {
      const { media, bucket, picture } = await startWithPicture();
      pace.by = 40;
      bucket.mode = mode;

      const error = await media.save(await aPicture(), 'front').catch(reason => reason);

      expect(isAway(error)).toBe(true);
      expect(error).toMatchObject({
        status: 503,
        code: 'storage',
        message: 'The bucket does not answer. Try again later',
      });
      expect(idsOf(media.rows()), 'no row without a file').toEqual([picture.id]);
    },
  );

  it('nothing is lost by deleting or by a backup', async () => {
    const { dresser, media, bucket, picture } = await startWithPicture();
    pace.by = 40;
    bucket.mode = 'gone';

    await expect(media.remove(picture.id)).rejects.toMatchObject({ code: 'storage' });
    await expect(exportZip(dresser)).rejects.toMatchObject({ code: 'storage' });

    expect(idsOf(media.rows())).toEqual([picture.id]);
  });

  it('a page full of pictures gives up quickly once that is known', async () => {
    const { media, bucket, picture } = await startWithPicture();
    pace.by = 40;
    bucket.mode = 'gone';
    await expect(media.read(picture.id)).rejects.toMatchObject({ code: 'storage' });
    const start = Date.now();

    const answers = await Promise.allSettled(
      Array.from({ length: 40 }, () => media.read(picture.id)),
    );

    expect(Date.now() - start).toBeLessThan(1500);
    expect(answers.every(answer => answer.status === 'rejected')).toBe(true);
  });

  it('a job waits for it without using up its tries', async () => {
    const { store, media, jobs, bucket } = await start();
    let runs = 0;
    let deaths = 0;
    const savePicture = async () => {
      runs++;
      await media.save(await aPicture(), 'front');
    };
    const countDeath = () => {
      deaths++;
    };
    jobs.on('look', savePicture, { tries: 1, dead: countDeath });
    const database = store.db.$client;
    const job = () =>
      database.prepare('select state, tries, run_at from jobs').get() as {
        state: string;
        tries: number;
        run_at: number;
      };
    pace.by = 40;
    bucket.mode = 'error';

    jobs.add('look', {}, { key: 'k' });

    await expect.poll(() => runs).toBe(1);
    await expect.poll(() => job().run_at).toBeGreaterThan(Date.now() + 30_000);
    expect(job()).toMatchObject({ state: 'queued', tries: 0 });
    expect(deaths).toBe(0);

    // it is back, and the minute is over
    pace.by = 1;
    bucket.mode = 'ok';
    database.prepare('update jobs set run_at=0').run();
    jobs.start();

    await expect.poll(job, { timeout: 8000 }).toMatchObject({ state: 'done' });
    expect(media.rows()).toHaveLength(1);
  });
});

it('a bucket that asks to slow down gets another try', async () => {
  const { media, bucket, picture } = await startWithPicture();
  bucket.mode = 'busy';

  expect(await media.exists(picture.id)).toBe(true);
});

describe('the check says what is wrong', () => {
  it.each([
    ['a wrong secret', { S3_SECRET_ACCESS_KEY: 'wrong' }, 'The bucket did not accept the key'],
    ['a key that is none', { S3_ACCESS_KEY_ID: 'short' }, 'The bucket did not accept the key'],
    ['a wrong name', { S3_BUCKET: 'other' }, 'There is no bucket called other'],
    ['a wrong region', { S3_REGION: 'eu-west-1' }, 'Set S3_REGION=auto'],
  ])('with %s', async (_, settings, sentence) => {
    const bucket = await startBucket();
    const { files } = await startStorage({ env: { ...bucket.env, ...settings } });

    await expect(files.check()).rejects.toThrow(sentence);
  });

  it.each([
    ['a key that may do nothing', 'denied', 'may not read and write'],
    ['a bucket that damages files', 'rot', 'what was written cannot be read'],
  ] as const)('with %s', async (_, mode, sentence) => {
    const { files, bucket } = await start();
    bucket.mode = mode;

    await expect(files.check()).rejects.toThrow(sentence);
  });
});
