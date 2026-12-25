// Pictures and other files, on the disk and in a bucket. Moving them is in storage-moving.test.ts, a bucket out of reach in storage-away.test.ts, backups in storage-backup.test.ts.
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import Fastify from 'fastify';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import type { Media } from '../../../server/core/media.ts';
import { as, OWNER } from '../../../server/core/user.ts';
import { retire } from '../../../server/storage/retire.ts';
import { bucketFrom } from '../../../server/storage/s3-settings.ts';
import { serve } from '../../../server/storage/serve.ts';
import { home } from '../../../server/storage/storage.ts';
import type { FakeS3 } from '../../fakes/s3.ts';
import {
  ANN,
  aFolder,
  aPicture,
  filesIn,
  startBucket,
  startStorage,
  stopAfterTest,
  type TestStorage,
} from '../../fixtures/storage.ts';

const KEEP_FOR_A_YEAR = 'private, max-age=31536000, immutable';

/** Asks for pictures the way a browser does: get('<id>?w=300', { range: … }). */
function pictureServer(media: Media) {
  const app = Fastify();
  stopAfterTest(() => app.close());
  app.get<{ Params: { id: string }; Querystring: { w?: string } }>(
    '/media/:id',
    (request, reply) => {
      const width = request.query.w ? +request.query.w : undefined;
      return serve(request, reply, media.show(request.params.id, width), {
        'cache-control': KEEP_FOR_A_YEAR,
      });
    },
  );
  return (address: string, headers = {}, method: 'GET' | 'HEAD' = 'GET') =>
    app.inject({ method, url: '/media/' + address, headers });
}

const keysOf = async ({ files }: TestStorage, prefix: string) =>
  (await files.list(prefix)).map(file => file.key).sort();
const storedSizes = (bucket: FakeS3) =>
  bucket.calls.filter(call => call.op === 'PUT' && call.key.includes('sized')).length;

describe.each(['disk', 'bucket'])('files in the %s', kind => {
  async function start() {
    // short pages, so that every list here takes more than one
    const bucket = kind === 'bucket' ? await startBucket({ page: 3 }) : undefined;
    const storage = await startStorage({ env: bucket?.env });
    return { ...storage, storage, bucket };
  }
  async function startWithPicture() {
    const started = await start();
    const picture = await started.media.save(await aPicture(), 'front');
    return {
      ...started,
      picture,
      key: `u/${OWNER}/media/${picture.id}.jpg`,
      smallKey: `u/${OWNER}/sized/${picture.id}-320.webp`,
      get: pictureServer(started.media),
    };
  }

  describe('a picture', () => {
    it('is kept once, below the person it belongs to', async () => {
      const { storage, dir, key, bucket } = await startWithPicture();

      expect(await keysOf(storage, home(OWNER))).toEqual([key]);
      if (bucket) {
        expect(filesIn(dir)).toEqual([]);
      }
    });

    it('is sent as it is kept, and may stay in the browser', async () => {
      const { media, picture, get } = await startWithPicture();

      const answer = await get(picture.id);

      expect(answer.statusCode).toBe(200);
      expect(answer.headers).toMatchObject({
        'content-type': 'image/jpeg',
        'content-length': String(picture.bytes),
        etag: `"${picture.id}"`,
        'accept-ranges': 'bytes',
        'cache-control': KEEP_FOR_A_YEAR,
      });
      expect(answer.rawPayload.length).toBe(picture.bytes);
      expect(answer.rawPayload.equals(await media.read(picture.id))).toBe(true);
    });

    it('gets a smaller size made once, also when twenty ask at the same time', async () => {
      const { storage, bucket, picture, key, smallKey, get } = await startWithPicture();

      const answers = await Promise.all(
        Array.from({ length: 20 }, () => get(picture.id + '?w=300')),
      );

      const [first] = answers;
      for (const answer of answers) {
        expect(answer.statusCode).toBe(200);
        expect(answer.rawPayload.equals(first.rawPayload)).toBe(true);
      }
      expect((await sharp(first.rawPayload).metadata()).width).toBe(320);
      // it is stored after the answer has gone out
      await expect.poll(() => keysOf(storage, home(OWNER))).toEqual([key, smallKey]);
      if (bucket) {
        expect(storedSizes(bucket)).toBe(1);
      }
    });

    it('comes from memory the second time', async () => {
      const { storage, bucket, picture, key, smallKey, get } = await startWithPicture();
      await get(picture.id + '?w=300');
      await expect.poll(() => keysOf(storage, home(OWNER))).toEqual([key, smallKey]);
      const callsBefore = bucket?.calls.length;

      await get(picture.id + '?w=300');

      expect(bucket?.calls.length).toBe(callsBefore);
    });

    it('is framed for a product box once, and that goes with it', async () => {
      const { storage, media, picture, key } = await startWithPicture();
      const frame = (original: Buffer, width: number) => sharp(original).resize(width).toBuffer();
      const look = () => as(OWNER, () => media.showTile(picture.id, 300, frame).load());
      const tileKey = `u/${OWNER}/sized/${picture.id}-tile-320.webp`;

      await look();

      await expect.poll(() => keysOf(storage, home(OWNER))).toEqual([key, tileKey]);
      await as(OWNER, () => media.remove(picture.id));
      expect(await keysOf(storage, home(OWNER))).toEqual([]);
    });

    it('is gone with all its sizes, and an error is not kept by the browser', async () => {
      const { storage, media, picture, key, smallKey, get } = await startWithPicture();
      await get(picture.id + '?w=300');
      await expect.poll(() => keysOf(storage, home(OWNER))).toEqual([key, smallKey]);

      await media.remove(picture.id);

      expect(await keysOf(storage, home(OWNER))).toEqual([]);
      const answer = await get(picture.id + '?w=300');
      expect(answer.statusCode).toBe(404);
      expect(answer.headers['cache-control']).toBeUndefined();
    });

    it('that never was is not found', async () => {
      const { get } = await startWithPicture();

      expect((await get('mnothere1')).statusCode).toBe(404);
    });
  });

  describe.each([
    ['whole', ''],
    ['small', '?w=300'],
  ])('a browser that asks for a %s picture', (_, size) => {
    async function startWithAnswer() {
      const { picture, get } = await startWithPicture();
      const address = picture.id + size;
      const whole = await get(address);
      return { address, get, body: whole.rawPayload, etag: whole.headers.etag as string };
    }

    it('gets the part it wants', async () => {
      const { address, get, body } = await startWithAnswer();

      const answer = await get(address, { range: 'bytes=5-14' });

      expect(answer.statusCode).toBe(206);
      expect(answer.headers['content-range']).toBe(`bytes 5-14/${body.length}`);
      expect(answer.rawPayload.equals(body.subarray(5, 15))).toBe(true);
    });

    it('is told when there is no such part, and does not keep that answer', async () => {
      const { address, get } = await startWithAnswer();

      const answer = await get(address, { range: 'bytes=99999999-' });

      expect(answer.statusCode).toBe(416);
      expect(answer.headers['cache-control']).toBeUndefined();
    });

    it('is not sent again what it already has', async () => {
      const { address, get, etag } = await startWithAnswer();

      const answer = await get(address, { 'if-none-match': etag });

      expect(answer.statusCode).toBe(304);
      expect(answer.rawPayload.length).toBe(0);
    });

    it('gets all of it when its part is of another version', async () => {
      const { address, get } = await startWithAnswer();

      const answer = await get(address, { range: 'bytes=0-1', 'if-range': '"other"' });

      expect(answer.statusCode).toBe(200);
    });

    it('can ask for the headers alone', async () => {
      const { address, get, body } = await startWithAnswer();

      const answer = await get(address, {}, 'HEAD');

      expect(answer.statusCode).toBe(200);
      expect(answer.headers['content-length']).toBe(String(body.length));
      expect(answer.rawPayload.length).toBe(0);
    });
  });

  describe('two people', () => {
    async function startWithTwo() {
      const started = await start();
      const { media } = started;
      const ofOwner = await as(OWNER, async () => media.save(await aPicture(), 'body'));
      const ofAnn = await as(ANN, async () => media.save(await aPicture('#aa2200'), 'body'));
      return { ...started, ofOwner, ofAnn, annsKey: `u/${ANN}/media/${ofAnn.id}.jpg` };
    }

    it('never see a picture of each other: neither files, nor sizes, nor memory', async () => {
      const { media, ofOwner, ofAnn } = await startWithTwo();
      const annsSmall = await as(ANN, () => media.show(ofAnn.id, 160).load());
      await annsSmall.open();

      await as(OWNER, async () => {
        const ownSmall = await media.show(ofOwner.id, 160).load();
        await ownSmall.open();
        expect(() => media.show(ofAnn.id, 160)).toThrow('gone');
        await expect(media.read(ofAnn.id)).rejects.toMatchObject({ status: 404 });
        expect(await media.exists(ofAnn.id)).toBe(false);
      });
    });

    it('cannot delete a picture of each other', async () => {
      const { storage, media, ofAnn, annsKey } = await startWithTwo();

      await as(OWNER, () => media.remove(ofAnn.id));

      expect(await as(ANN, () => media.exists(ofAnn.id))).toBe(true);
      expect(await keysOf(storage, home(ANN))).toEqual([annsKey]);
    });

    it('cannot leave their folder with a crafted name', async () => {
      const { files } = await startWithTwo();

      expect(() => home('../owner')).toThrow();
      expect(() => home('')).toThrow();
      await expect(files.get(`u/${ANN}/../owner/x`)).rejects.toThrow('Not a storage key');
    });

    it('are removed one by one: the files are set aside, not erased, and nothing is left', async () => {
      const { storage, files, media, ofOwner, ofAnn } = await startWithTwo();
      await as(ANN, () => media.show(ofAnn.id, 160).load());
      await expect.poll(async () => (await keysOf(storage, home(ANN))).length).toBe(2);

      await retire(files, ANN, new Date(2026, 11, 24, 12));

      expect(await keysOf(storage, home(ANN))).toEqual([]);
      expect(await keysOf(storage, 'removed/')).toEqual([
        `removed/${ANN}-2026-12-24/media/${ofAnn.id}.jpg`,
      ]);
      expect(await as(OWNER, () => media.exists(ofOwner.id))).toBe(true);
    });
  });

  it('are tried out by the check, which leaves nothing behind', async () => {
    const { storage, files } = await start();

    await files.check();

    expect(await keysOf(storage, 'check/')).toEqual([]);
  });
});

describe('a bucket', () => {
  const MD5_OF_X = '9dd4e461268c8034f5c8564e155c67a6';

  /** Two servers with a folder each in one bucket. The first has 2300 files, the second one. */
  async function startWithTwoServers() {
    const bucket = await startBucket();
    const first = bucketFrom({ ...bucket.env, S3_PREFIX: '/dresser/one/' })!;
    const second = bucketFrom({ ...bucket.env, S3_PREFIX: 'dresser/two' })!;
    for (let number = 0; number < 2300; number++) {
      bucket.objects.set(`dresser/one/u/x/media/m${number}`, {
        body: Buffer.from('x'),
        type: '',
        md5: MD5_OF_X,
        at: new Date(),
      });
    }
    await second.put('u/x/media/m1', Buffer.from('two'));
    return { bucket, first };
  }

  it('gives a long list page by page, and only of the folder of this server', async () => {
    const { first } = await startWithTwoServers();

    const files = await first.list('u/x/');

    expect(files).toHaveLength(2300);
    expect(files[0]).toMatchObject({ bytes: 1, sum: MD5_OF_X });
    expect(files[0].key.startsWith('u/x/media/m')).toBe(true);
  });

  it('deletes a thousand at once, and nothing of the other server', async () => {
    const { bucket, first } = await startWithTwoServers();
    const files = await first.list('u/x/');

    await first.remove(files.map(file => file.key));

    expect([...bucket.objects.keys()]).toEqual(['dresser/two/u/x/media/m1']);
    expect(bucket.calls.filter(call => call.op === 'POST bucket')).toHaveLength(3);
  });

  it('gets a file too large for memory from the disk as it is', async () => {
    const bucket = await startBucket();
    const path = join(aFolder(), 'big');
    const content = randomBytes(30e6);
    writeFileSync(path, content);

    const sent = await bucketFrom(bucket.env)!.put('backups/big', { file: path });

    const stored = bucket.objects.get('backups/big')!;
    expect(stored.body.equals(content)).toBe(true);
    expect(sent).toEqual({ bytes: 30e6, sum: stored.md5 });
  });
});
