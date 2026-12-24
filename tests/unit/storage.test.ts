import { randomBytes } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import Database from 'better-sqlite3';
import Fastify from 'fastify';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Dresser } from '../../server/core/context.ts';
import { openDb } from '../../server/core/db.ts';
import { Jobs } from '../../server/core/jobs.ts';
import { Media } from '../../server/core/media.ts';
import { users } from '../../server/core/schema.ts';
import { Store } from '../../server/core/store.ts';
import { as, OWNER } from '../../server/core/user.ts';
import {
  copies,
  exportZip,
  nightly,
  openCopy,
  restoreZip,
} from '../../server/modules/system/backup.ts';
import { Moving, openFiles } from '../../server/storage/moving.ts';
import { bucketFrom, pace, sign } from '../../server/storage/s3.ts';
import { serve, spanOf } from '../../server/storage/serve.ts';
import { check, home, isAway, retire } from '../../server/storage/storage.ts';
import { type FakeS3, startS3 } from '../fakes/s3.ts';
import { signIn } from '../fakes/session.ts';

const ANN = 'ann1234567';
const NO = {};
const dirs: string[] = [];
const open: (() => unknown)[] = [];
const folder = () => {
  const d = mkdtempSync(join(tmpdir(), 'dresser-'));
  dirs.push(d);
  return d;
};
const on = (d: string) =>
  existsSync(d)
    ? readdirSync(d, { recursive: true, withFileTypes: true })
        .filter(f => f.isFile())
        .map(f => join(f.parentPath, f.name).slice(d.length + 1))
        .sort()
    : [];
const bucket = async (o = {}): Promise<FakeS3> => {
  const s = await startS3(o);
  open.push(s.close);
  return s;
};
const picture = (colour = '#26304f', w = 900) =>
  sharp({ create: { width: w, height: 1100, channels: 3, background: colour } })
    .jpeg()
    .toBuffer();
/** The parts of Dresser that have to do with files, for the owner and Ann. */
async function some(env: Record<string, string> = NO, dir = folder()) {
  const store = new Store(openDb(':memory:'));
  const now = new Date();
  for (const [id, name] of [
    [OWNER, 'Sam'],
    [ANN, 'Ann'],
  ]) {
    store.db
      .insert(users)
      .values({
        id,
        name,
        email: `${name}@example.com`,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      })
      .run();
  }
  const files = await openFiles(dir, env);
  const media = new Media(store, files);
  const said: object[] = [];
  const log = {
    info: () => {},
    warn: () => {},
    error: (o: object) => {
      said.push(o);
    },
  };
  const jobs = new Jobs(store, log);
  open.push(
    () => jobs.stop(),
    () => files.stop(),
  );
  return {
    r: { store, media, jobs, log } as unknown as Dresser,
    store,
    media,
    files,
    dir,
    jobs,
    said,
  };
}
const all = async (s: AsyncIterable<Buffer>) => {
  const p: Buffer[] = [];
  for await (const c of s) {
    p.push(c);
  }
  return Buffer.concat(p);
};
beforeEach(() => {
  pace.by = 1;
});
afterEach(async () => {
  for (const f of open.splice(0).reverse()) {
    await f();
  }
  for (const d of dirs.splice(0)) {
    rmSync(d, { recursive: true, force: true });
  }
});

test('the signature is the one AWS publishes as an example', () => {
  const ex = {
    keyId: 'AKIAIOSFODNN7EXAMPLE',
    secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    region: 'us-east-1',
    at: new Date('2013-05-24T00:00:00Z'),
    hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  };
  const sig = (o: object) =>
    sign({ ...ex, method: 'GET', url: '', ...o }).authorization.split('Signature=')[1];
  const at = 'https://examplebucket.s3.amazonaws.com';
  expect(sig({ url: at + '/test.txt', headers: { range: 'bytes=0-9' } })).toBe(
    'f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41',
  );
  expect(sig({ url: at + '/?max-keys=2&prefix=J' })).toBe(
    '34b48302e7b5fa45bde8084f4b7868a86f0a534bc59db6670ed5711ef69dc6f7',
  );
  expect(
    sig({
      method: 'PUT',
      url: at + '/test%24file.text',
      headers: {
        date: 'Fri, 24 May 2013 00:00:00 GMT',
        'x-amz-storage-class': 'REDUCED_REDUNDANCY',
      },
      hash: '44ce7dd67c959e0d3524ffac1771dfbba87d2b6b4b4e99e42034a8b803f8b072',
    }),
  ).toBe('98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd');
});
test('the settings of a bucket: the address Cloudflare shows works, half of them stops the start', () => {
  const env = {
    S3_ENDPOINT: 'https://abc.eu.r2.cloudflarestorage.com/wardrobe',
    S3_BUCKET: 'wardrobe',
    S3_ACCESS_KEY_ID: 'k',
    S3_SECRET_ACCESS_KEY: 's',
  };
  expect(bucketFrom(env)).toMatchObject({
    name: 'R2',
    b: { endpoint: 'https://abc.eu.r2.cloudflarestorage.com', pathStyle: true, region: 'auto' },
  });
  expect(bucketFrom({})).toBeNull();
  expect(bucketFrom({ S3_ENDPOINT: '', S3_BUCKET: ' ' })).toBeNull();
  expect(() => bucketFrom({ ...env, S3_BUCKET: '' })).toThrow('S3_BUCKET is missing');
  expect(() => bucketFrom({ ...env, S3_ENDPOINT: 'https://x.com/other' })).toThrow(
    'must end after the host',
  );
  expect(bucketFrom({ ...env, S3_ENDPOINT: 's3.eu-west-1.amazonaws.com' })!.b.pathStyle).toBe(
    false,
  );
  expect(bucketFrom({ ...env, S3_FORCE_PATH_STYLE: '0' })!.b.pathStyle).toBe(false);
});
test('which part of a file is meant', () => {
  expect(spanOf('bytes=0-9', 100)).toEqual({ from: 0, to: 9 });
  expect(spanOf('bytes=90-', 100)).toEqual({ from: 90, to: 99 });
  expect(spanOf('bytes=-5', 100)).toEqual({ from: 95, to: 99 });
  expect(spanOf('bytes=50-500', 100)).toEqual({ from: 50, to: 99 });
  expect(spanOf('bytes=-500', 100)).toEqual({ from: 0, to: 99 });
  for (const r of ['bytes=100-', 'bytes=-0']) {
    expect(spanOf(r, 100), r).toBeNull();
  }
  for (const r of [undefined, 'bytes=-', 'bytes=9-3', 'bytes=0-1,5-6', 'pages=1-2']) {
    expect(spanOf(r, 100), String(r)).toBeUndefined();
  }
});

describe.each(['disk', 'bucket'])('files in the %s', kind => {
  let s: FakeS3 | undefined;
  const env = async () => {
    s = kind === 'bucket' ? await bucket({ page: 3 }) : undefined;
    return s?.env ?? NO;
  };
  test('a picture is kept, shown in every size, and gone with all of them', async () => {
    const x = await some(await env());
    const m = await as(OWNER, async () => x.media.save(await picture(), 'front'));
    const key = `u/${OWNER}/media/${m.id}.jpg`;
    const names = async () => (await x.files.list(home(OWNER))).map(o => o.key).sort();
    expect(await names()).toEqual([key]);
    if (kind === 'bucket') {
      expect(on(x.dir)).toEqual([]);
    }
    const app = Fastify();
    open.push(() => app.close());
    app.get<{ Params: { id: string }; Querystring: { w?: string } }>('/media/:id', (q, a) =>
      as(OWNER, () =>
        serve(q, a, x.media.show(q.params.id, q.query.w ? +q.query.w : undefined), {
          'cache-control': 'private, max-age=31536000, immutable',
        }),
      ),
    );
    const get = (u: string, headers = {}, method: 'GET' | 'HEAD' = 'GET') =>
      app.inject({ method, url: '/media/' + u, headers });
    const whole = await get(m.id);
    const body = whole.rawPayload;
    expect(whole.statusCode).toBe(200);
    expect(whole.headers).toMatchObject({
      'content-type': 'image/jpeg',
      'content-length': String(m.bytes),
      etag: `"${m.id}"`,
      'accept-ranges': 'bytes',
      'cache-control': 'private, max-age=31536000, immutable',
    });
    expect(body.length).toBe(m.bytes);
    expect(body.equals(await as(OWNER, () => x.media.read(m.id)))).toBe(true);
    // twenty at once make it once
    const many = await Promise.all(Array.from({ length: 20 }, () => get(m.id + '?w=300')));
    for (const y of many) {
      expect(y.statusCode).toBe(200);
      expect(y.rawPayload.equals(many[0].rawPayload)).toBe(true);
    }
    expect((await sharp(many[0].rawPayload).metadata()).width).toBe(320);
    if (s) {
      await expect
        .poll(
          () =>
            s!.calls.filter(c => c.op === 'PUT' && c.key.includes('sized'))
              .length /* it is stored after the answer has gone out */,
        )
        .toBe(1);
    }
    const before = s?.calls.length;
    await get(m.id + '?w=300');
    expect(s?.calls.length, 'the second time comes from memory').toBe(before);
    await expect.poll(names).toEqual([key, `u/${OWNER}/sized/${m.id}-320.webp`]);
    for (const u of [m.id, m.id + '?w=300']) {
      const f = (await get(u)).rawPayload;
      const part = await get(u, { range: 'bytes=5-14' });
      const tag = (await get(u)).headers.etag as string;
      expect(part.statusCode).toBe(206);
      expect(part.headers['content-range']).toBe(`bytes 5-14/${f.length}`);
      expect(part.rawPayload.equals(f.subarray(5, 15))).toBe(true);
      const no = await get(u, { range: 'bytes=99999999-' });
      expect(no.statusCode).toBe(416);
      expect(no.headers['cache-control']).toBeUndefined();
      const same = await get(u, { 'if-none-match': tag });
      expect(same.statusCode).toBe(304);
      expect(same.rawPayload.length).toBe(0);
      expect((await get(u, { range: 'bytes=0-1', 'if-range': '"other"' })).statusCode).toBe(200);
      const h = await get(u, {}, 'HEAD');
      expect([h.statusCode, h.headers['content-length'], h.rawPayload.length]).toEqual([
        200,
        String(f.length),
        0,
      ]);
    }
    expect((await get('mnothere1')).statusCode).toBe(404);
    await as(OWNER, () => x.media.remove(m.id));
    expect(await names()).toEqual([]);
    const gone = await get(m.id + '?w=300');
    expect(gone.statusCode).toBe(404);
    expect(gone.headers['cache-control']).toBeUndefined();
  });
  test('two people never meet: neither files, nor sizes, nor memory', async () => {
    const x = await some(await env());
    const a = await as(OWNER, async () => x.media.save(await picture(), 'body'));
    const b = await as(ANN, async () => x.media.save(await picture('#aa2200'), 'body'));
    await as(OWNER, async () => {
      const f = await x.media.show(a.id, 160).load();
      await f.open();
      expect(() => x.media.show(b.id, 160)).toThrow('gone');
      await expect(x.media.read(b.id)).rejects.toMatchObject({ status: 404 });
      await x.media.remove(b.id);
      expect(await x.media.exists(b.id)).toBe(false);
    });
    expect(await as(ANN, () => x.media.exists(b.id))).toBe(true);
    expect((await x.files.list(home(ANN))).map(o => o.key)).toEqual([`u/${ANN}/media/${b.id}.jpg`]);
    expect(() => home('../owner')).toThrow();
    expect(() => home('')).toThrow();
    await expect(x.files.get(`u/${ANN}/../owner/x`)).rejects.toThrow('Not a storage key');
    // removed: set aside, not erased, and nothing left where it was
    await as(ANN, () => x.media.show(b.id, 160).load());
    await expect.poll(async () => (await x.files.list(home(ANN))).length).toBe(2);
    await retire(x.files, ANN, new Date(2026, 11, 24, 12));
    expect(await x.files.list(home(ANN))).toEqual([]);
    expect((await x.files.list('removed/')).map(o => o.key)).toEqual([
      `removed/${ANN}-2026-12-24/media/${b.id}.jpg`,
    ]);
    expect(await as(OWNER, () => x.media.exists(a.id))).toBe(true);
  });
  const STYLE = {
    at: 1,
    summary: '',
    likes: [],
    avoids: [],
    pieces: [],
    corrected: 'Navy and plain',
  };
  test('a backup goes out and comes back, a few pictures in memory at a time', async () => {
    const x = await some(await env());
    const ids: string[] = [];
    await as(OWNER, async () => {
      for (let i = 0; i < 9; i++) {
        ids.push(
          (
            await x.media.save(
              await sharp(randomBytes(1500 * 1500 * 3), {
                raw: { width: 1500, height: 1500, channels: 3 },
              })
                .jpeg({ quality: 95 })
                .toBuffer(),
              'front',
            )
          ).id,
        );
      }
      x.store.firstTime('mail:1');
      x.store.spend('label', 0.5);
      x.store.setKv('finds:style', STYLE);
      x.store.setKv('finds:forgotten', { 'colour:burgundy': 5 });
    });
    await as(ANN, async () => {
      await x.media.save(await picture(), 'front');
    });
    const gets = () => s?.calls.filter(c => c.op === 'GET').length ?? 0;
    const was = gets();
    const { zip } = await as(OWNER, () => exportZip(x.r));
    if (s) {
      await new Promise(ok => setTimeout(ok, 700));
      expect(gets() - was, 'nobody reads yet, so it does not run ahead').toBeLessThan(9);
    }
    const file = join(folder(), 'b.zip');
    writeFileSync(file, await all(zip));
    const size = on(dirname(file)).length;
    expect(size).toBe(1);
    // back into another server, for somebody else, whose own things go and whose neighbour keeps theirs
    const y = await some(kind === 'bucket' ? (await bucket()).env : NO);
    const kept = await as(OWNER, async () => y.media.save(await picture(), 'front'));
    await as(ANN, async () => {
      await y.media.save(await picture(), 'front');
    });
    const back = await as(ANN, () => restoreZip(y.r, file));
    expect(back).toMatchObject({ pictures: 9 });
    expect(back.safety).toMatch(/^before-restore-/);
    await as(ANN, async () => {
      expect(
        y.media
          .rows()
          .map(m => m.id)
          .sort(),
      ).toEqual([...ids].sort());
      expect((await y.media.read(ids[0])).equals(await as(OWNER, () => x.media.read(ids[0])))).toBe(
        true,
      );
      expect(y.store.firstTime('mail:1')).toBe(false);
      expect(y.store.kv('finds:style')).toEqual(STYLE);
      expect(y.store.kv('finds:forgotten')).toEqual({ 'colour:burgundy': 5 });
      expect(y.store.spent(0)).toBe(0.5);
      await restoreZip(y.r, file);
      expect(y.store.spent(0)).toBe(0.5);
    });
    expect(await as(OWNER, () => y.media.exists(kept.id))).toBe(true);
    // one picture is gone while the zip is being made: broken off, not quietly incomplete
    const bad = await as(OWNER, () => exportZip(x.r));
    await x.files.remove(ids.map(i => `u/${OWNER}/media/${i}.jpg`));
    await expect(all(bad.zip)).rejects.toThrow('gone');
  }, 60_000);
  test('seven nightly copies are kept, one file for everybody, and what only an old copy knew goes with it', async () => {
    const x = await some(await env());
    const day = (d: number) => new Date(2026, 5, d, 4).getTime();
    const go = (t: number) => as(OWNER, () => nightly(x.r, t));
    const m = await as(ANN, async () => x.media.save(await picture(), 'front'));
    for (let d = 1; d <= 9; d++) {
      await go(day(d));
    }
    await go(day(9));
    const names = async () => (await copies(x.r)).map(c => c.name).sort();
    expect(await names()).toEqual([3, 4, 5, 6, 7, 8, 9].map(d => `dresser-2026-06-0${d}.db`));
    const f = join(folder(), 'copy.db');
    writeFileSync(f, await all((await openCopy(x.r, 'dresser-2026-06-09.db'))!.stream));
    const d = new Database(f, { readonly: true });
    expect(d.prepare('select user_id, id from media').all()).toEqual([{ user_id: ANN, id: m.id }]);
    d.close();
    expect(await openCopy(x.r, '../dresser.db')).toBeNull();
    expect(await openCopy(x.r, 'dresser-2020-01-01.db')).toBeNull();
    await x.files.put('backups/before-restore-2026-06-09-abcde.db', { file: f });
    as(ANN, () => x.media.forget(m.id));
    await go(Date.now() + 29 * 864e5);
    expect(await x.files.head(`u/${ANN}/media/${m.id}.jpg`)).not.toBeNull();
    await go(Date.now() + 31 * 864e5);
    expect(await x.files.head(`u/${ANN}/media/${m.id}.jpg`)).toBeNull();
    expect((await names()).some(n => n.startsWith('before'))).toBe(false);
    expect(readdirSync(tmpdir()).filter(n => n.startsWith(`dresser-tmp-${process.pid}-`))).toEqual(
      [],
    );
  });
  test('the check writes, reads, lists, copies and deletes, and leaves nothing', async () => {
    const x = await some(await env());
    await x.files.check();
    expect(await x.files.list('check/')).toEqual([]);
  });
});

test('long lists come in pages, many are deleted at once, and a folder in the bucket keeps two servers apart', async () => {
  const s = await bucket();
  const a = bucketFrom({ ...s.env, S3_PREFIX: '/dresser/one/' })!;
  const b = bucketFrom({ ...s.env, S3_PREFIX: 'dresser/two' })!;
  for (let i = 0; i < 2300; i++) {
    s.objects.set(`dresser/one/u/x/media/m${i}`, {
      body: Buffer.from('x'),
      type: '',
      md5: '9dd4e461268c8034f5c8564e155c67a6',
      at: new Date(),
    });
  }
  await b.put('u/x/media/m1', Buffer.from('two'));
  const l = await a.list('u/x/');
  expect(l).toHaveLength(2300);
  expect(l[0]).toMatchObject({ bytes: 1, sum: '9dd4e461268c8034f5c8564e155c67a6' });
  expect(l[0].key.startsWith('u/x/media/m')).toBe(true);
  await a.remove(l.map(o => o.key));
  expect([...s.objects.keys()]).toEqual(['dresser/two/u/x/media/m1']);
  expect(s.calls.filter(c => c.op === 'POST bucket')).toHaveLength(3);
});
test('a file too large for memory is sent from the disk as it is', async () => {
  const s = await bucket();
  const f = join(folder(), 'big');
  const b = randomBytes(30e6);
  writeFileSync(f, b);
  const sent = await bucketFrom(s.env)!.put('backups/big', { file: f });
  expect(s.objects.get('backups/big')!.body.equals(b)).toBe(true);
  expect(sent).toEqual({ bytes: 30e6, sum: s.objects.get('backups/big')!.md5 });
});

/** A data folder as version 1 left it. */
async function old(dir = folder()) {
  const pics = await Promise.all(
    Array.from({ length: 6 }, async (_, i) => ({
      id: `mold${i}abcdef`,
      kind: 'front',
      mime: 'image/jpeg',
      w: 900,
      h: 1100,
      bytes: 0,
      created: i,
      body: await picture(`#${i}${i}4455`),
    })),
  );
  const put = (p: string, b: Buffer | string) => {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), b);
  };
  for (const p of pics) {
    p.bytes = p.body.length;
    put(`media/${p.id.slice(1, 3)}/${p.id}.jpg`, p.body);
    put(`media/sized/${p.id}-320.webp`, 'small');
  }
  put('media/inbox/fabc.pdf', '%PDF-1');
  put('machine/manual.pdf', '%PDF-2');
  put('backups/dresser-2026-12-01.db', 'copy');
  put('backups/mine.txt', 'by hand');
  put('media/notes.txt', 'by hand');
  put('dresser.db', 'live');
  put('secret.key', 'key');
  return {
    dir,
    pics,
    add: (m: Media) =>
      as(OWNER, () => {
        for (const { body: _, ...p } of pics) {
          m.add(p);
        }
      }),
  };
}
const MOVED = [
  'backups/dresser-2026-12-01.db',
  'u/owner/files/inbox/fabc.pdf',
  'u/owner/files/manual.pdf',
  ...Array.from({ length: 6 }, (_, i) => `u/owner/media/mold${i}abcdef.jpg`),
];
const STAY = ['backups/mine.txt', 'dresser.db', 'media/notes.txt', 'secret.key'];

test('files of an earlier version move to the bucket, can be seen all the time, and only then leave the disk', async () => {
  const s = await bucket();
  const o = await old();
  const x = await some(s.env, o.dir);
  o.add(x.media);
  expect([x.files.left, x.files.total]).toEqual([9, 9]);
  const look = () =>
    as(OWNER, () =>
      Promise.all(
        o.pics.map(async p => {
          expect((await x.media.read(p.id)).equals(p.body), p.id).toBe(true);
        }),
      ),
    );
  await look();
  expect(s.objects.size).toBe(0);
  expect((await x.files.list('u/owner/')).length).toBe(8);
  expect((await as(OWNER, () => x.media.show(o.pics[0].id, 320).load())).bytes).toBeGreaterThan(20);
  const run = x.files.run(x.r.log as any);
  for (let i = 0; i < 5; i++) {
    await look();
  }
  await run;
  await look();
  expect([x.files.left, x.files.done, x.files.error]).toEqual([0, 9, undefined]);
  expect([...s.objects.keys()].filter(k => !k.includes('/sized/')).sort()).toEqual(MOVED);
  expect(on(o.dir)).toEqual(STAY);
  expect(existsSync(join(o.dir, 'media', 'ol'))).toBe(false);
  expect(s.objects.get('u/owner/files/manual.pdf')!.type).toBe('application/pdf');
  await x.files.run();
  expect(x.files.total).toBe(0);
});
test('without a bucket they move into the new folders, and from there to a bucket that comes later', async () => {
  const o = await old();
  const x = await some(NO, o.dir);
  o.add(x.media);
  await x.files.run();
  expect(on(o.dir)).toEqual([...MOVED, ...STAY].sort());
  expect((await as(OWNER, () => x.media.read(o.pics[3].id))).equals(o.pics[3].body)).toBe(true);
  await as(OWNER, () => x.media.show(o.pics[3].id, 160).load());
  await expect.poll(() => on(o.dir).some(f => f.startsWith('u/owner/sized/'))).toBe(true); // it is kept after it was shown
  writeFileSync(join(o.dir, 'dresser-before-users.db'), 'old');
  const s = await bucket();
  const y = await some(s.env, o.dir);
  await y.files.run();
  expect([...s.objects.keys()].sort()).toEqual(['backups/before-users.db', ...MOVED].sort());
  expect(on(o.dir)).toEqual(STAY);
});
test('moving stops when the bucket goes away and goes on where it was', async () => {
  const s = await bucket();
  const o = await old();
  const x = await some(s.env, o.dir);
  o.add(x.media);
  pace.by = 40;
  s.mode = 'error';
  await x.files.run(x.r.log as any);
  expect(x.files.left).toBe(9);
  expect(x.files.error).toBe('The bucket does not answer. Try again later');
  expect(on(o.dir)).toHaveLength(STAY.length + 15);
  expect((await as(OWNER, () => x.media.read(o.pics[0].id))).length).toBe(o.pics[0].bytes);
  s.mode = 'slow';
  const t = Date.now();
  for (const p of o.pics) {
    expect(
      (await as(OWNER, () => x.media.show(p.id, 320).load())).bytes,
      'also small ones, at once',
    ).toBeGreaterThan(20);
  }
  expect(Date.now() - t).toBeLessThan(1000);
  s.mode = 'error';
  pace.by = 1;
  s.mode = 'ok';
  const y = await some(s.env, o.dir);
  await y.files.put('u/owner/files/manual.pdf', Buffer.from('newer'));
  await y.files.remove(['u/owner/media/mold0abcdef.jpg']);
  await y.files.run();
  expect(y.files.left).toBe(0);
  expect(
    s.objects.get('u/owner/files/manual.pdf')!.body.toString(),
    'a newer one is not overwritten',
  ).toBe('newer');
  expect(s.objects.has('u/owner/media/mold0abcdef.jpg'), 'a deleted one does not come back').toBe(
    false,
  );
  expect(on(o.dir)).toEqual(STAY);
});
test('deleting while it moves does not leave a copy behind', async () => {
  const s = await bucket();
  const o = await old();
  const x = await some(s.env, o.dir);
  o.add(x.media);
  const run = x.files.run();
  await as(OWNER, () => Promise.all(o.pics.map(p => x.media.remove(p.id))));
  await run;
  expect([...s.objects.keys()].sort()).toEqual(MOVED.filter(k => !k.includes('/media/')));
  expect(on(o.dir)).toEqual(STAY);
});
test('a file that arrives damaged stays on the disk', async () => {
  const s = await bucket();
  const o = await old();
  const x = await some(s.env, o.dir);
  o.add(x.media);
  s.mode = 'rot';
  await x.files.run(x.r.log as any);
  expect(x.files.left).toBe(9);
  expect(x.files.error).toContain('did not arrive whole');
  expect(x.said).toHaveLength(1);
  expect(on(o.dir)).toHaveLength(STAY.length + 15);
  expect((await as(OWNER, () => x.media.read(o.pics[0].id))).equals(o.pics[0].body)).toBe(true);
  s.mode = 'ok';
  await x.files.run();
  expect([x.files.left, x.files.error]).toEqual([0, undefined]);
});

test('when the bucket is away: a clear sentence, nothing half done, and it goes on by itself', async () => {
  const s = await bucket();
  const x = await some(s.env);
  const shot = await picture();
  const m = await as(OWNER, () => x.media.save(shot, 'front'));
  pace.by = 40;
  for (const mode of ['error', 'slow', 'gone'] as const) {
    s.mode = mode;
    const e = await as(OWNER, () => x.media.save(shot, 'front')).catch(e => e);
    expect(isAway(e), mode).toBe(true);
    expect(e).toMatchObject({
      status: 503,
      code: 'storage',
      message: 'The bucket does not answer. Try again later',
    });
  }
  await expect(as(OWNER, () => x.media.remove(m.id))).rejects.toMatchObject({ code: 'storage' });
  await expect(as(OWNER, () => exportZip(x.r))).rejects.toMatchObject({ code: 'storage' });
  expect(
    as(OWNER, () => x.media.rows()).map(r => r.id),
    'no row without a file, and none lost',
  ).toEqual([m.id]);
  // a page full of pictures gives up quickly once it is known
  const t = Date.now();
  await Promise.allSettled(Array.from({ length: 40 }, () => as(OWNER, () => x.media.read(m.id))));
  expect(Date.now() - t).toBeLessThan(1500);
  await new Promise(ok => setTimeout(ok, 300));
  pace.by = 1;
  s.mode = 'busy';
  expect(await as(OWNER, () => x.media.exists(m.id)), 'told to slow down').toBe(true);
  s.mode = 'ok';
  const y = await some({ ...s.env, S3_SECRET_ACCESS_KEY: 'wrong' });
  await expect(y.files.check()).rejects.toThrow('The bucket did not accept the key');
  await expect((await some({ ...s.env, S3_ACCESS_KEY_ID: 'short' })).files.check()).rejects.toThrow(
    'The bucket did not accept the key',
  );
  await expect((await some({ ...s.env, S3_BUCKET: 'other' })).files.check()).rejects.toThrow(
    'There is no bucket called other',
  );
  await expect((await some({ ...s.env, S3_REGION: 'eu-west-1' })).files.check()).rejects.toThrow(
    'Set S3_REGION=auto',
  );
  s.mode = 'denied';
  await expect(x.files.check()).rejects.toThrow('may not read and write');
  s.mode = 'rot';
  await expect(x.files.check()).rejects.toThrow('what was written cannot be read');
});
test('a job waits for the bucket without using up its tries', async () => {
  const s = await bucket();
  const x = await some(s.env);
  let ran = 0;
  let dead = 0;
  x.jobs.on(
    'look',
    async () => {
      ran++;
      await x.media.save(await picture(), 'front');
    },
    {
      tries: 1,
      dead: () => {
        dead++;
      },
    },
  );
  pace.by = 40;
  s.mode = 'error';
  as(OWNER, () => x.jobs.add('look', {}, { key: 'k' }));
  const now = () =>
    x.store.db.$client.prepare('select state, tries, run_at from jobs').get() as {
      state: string;
      tries: number;
      run_at: number;
    };
  await expect.poll(now, { timeout: 5000 }).toMatchObject({ state: 'queued', tries: 0 });
  await expect.poll(() => ran).toBe(1);
  await expect.poll(() => now().run_at).toBeGreaterThan(Date.now() + 30_000);
  expect(dead).toBe(0);
  pace.by = 1;
  s.mode = 'ok';
  x.store.db.$client.prepare('update jobs set run_at=0').run();
  x.jobs.start();
  await expect.poll(now, { timeout: 8000 }).toMatchObject({ state: 'done' });
  expect(as(OWNER, () => x.media.rows())).toHaveLength(1);
});

test('through the app: pictures come out of the bucket, and the copies of everybody are for the owner only', async () => {
  const s = await bucket();
  const dir = folder();
  const was = { ...process.env };
  Object.assign(process.env, s.env);
  open.push(() => {
    for (const k of Object.keys(s.env)) {
      if (was[k] === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = was[k];
      }
    }
  });
  const { build } = await import('../../server/app.ts');
  const { core } = await import('../../server/modules/wardrobe/wardrobe.routes.ts');
  const { system } = await import('../../server/modules/system/system.routes.ts');
  const r = await build({ db: ':memory:', dir, quiet: true, modules: [core, system] });
  open.push(() => r.app.close());
  const sam = await signIn(r);
  process.env.ALLOWED_EMAILS = 'eve@example.com';
  const eve = await signIn(r, 'eve@example.com');
  const call = (
    cookie: string,
    method: 'GET' | 'POST',
    url: string,
    payload?: Buffer,
    headers = {},
  ) => r.app.inject({ method, url, payload, headers: { 'x-dresser': '1', cookie, ...headers } });
  const form = async (b: Buffer) => {
    const x = 'xxBOUNDxx';
    return call(
      sam,
      'POST',
      '/api/media',
      Buffer.concat([
        Buffer.from(
          `--${x}\r\ncontent-disposition: form-data; name="file"; filename="a.jpg"\r\ncontent-type: image/jpeg\r\n\r\n`,
        ),
        b,
        Buffer.from(`\r\n--${x}--\r\n`),
      ]),
      { 'content-type': 'multipart/form-data; boundary=' + x },
    );
  };
  const up = await form(await picture());
  const m = up.json().data;
  expect(up.statusCode).toBe(200);
  expect([...s.objects.keys()]).toEqual([`u/${OWNER}/media/${m.id}.jpg`]);
  expect(on(dir).filter(f => !f.startsWith('secret'))).toEqual([]);
  const pic = await call(sam, 'GET', `/media/${m.id}?w=300`);
  expect(pic.statusCode).toBe(200);
  expect(pic.headers).toMatchObject({
    'content-type': 'image/webp',
    'cache-control': 'private, max-age=31536000, immutable',
    vary: expect.stringContaining('cookie'),
  });
  expect(JSON.stringify(pic.headers)).not.toContain(new URL(s.url).host);
  expect((await call(eve, 'GET', `/media/${m.id}`)).statusCode).toBe(404);
  expect((await call('', 'GET', `/media/${m.id}`)).statusCode).toBe(401);
  await as(OWNER, () => nightly(r));
  const sys = (await call(sam, 'GET', '/api/system')).json().data;
  expect(sys).toMatchObject({ pictures: { n: 1, bytes: m.bytes } });
  expect(Object.keys(sys).sort(), 'nothing about the server').toEqual([
    'pictures',
    'url',
    'version',
  ]);
  // the copies hold everybody's data, so nobody gets them through the app
  for (const c of [sam, eve]) {
    for (const u of ['/api/backups', '/api/backups/dresser-2026-12-22.db', '/api/storage/check']) {
      expect((await call(c, 'GET', u)).statusCode, u).toBe(404);
    }
  }
  s.mode = 'denied';
  const lost = await form(await picture('#003300'));
  expect([lost.statusCode, lost.json().code]).toEqual([503, 'storage']);
  const full = await call(sam, 'GET', '/media/' + m.id);
  expect(full.statusCode).toBe(503);
  expect(full.headers['cache-control']).toBeUndefined();
  expect((await call(sam, 'GET', '/api/state')).statusCode, 'the rest goes on').toBe(200);
});
