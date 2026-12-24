// A bucket at any service that speaks S3: Cloudflare R2, AWS, MinIO, Backblaze. Only the calls Dresser needs, signed here (AWS Signature 4) and sent with fetch.
// The official client does the same with 26 packages and 19 MB. What this one leaves out is uploads in parts, so one file can have 5 GB at most.
import { createHash, createHmac } from 'node:crypto';
import { createReadStream, openAsBlob } from 'node:fs';
import { Readable } from 'node:stream';
import { Away, type Body, type Files, type Obj, type Span, safe, typeOf } from './storage.ts';

export interface Bucket {
  endpoint: string;
  bucket: string;
  keyId: string;
  secret: string;
  region?: string /** a folder in the bucket, when it is shared with something else */;
  prefix?: string /** the bucket in the path (usual), or false: in front of the host */;
  pathStyle?: boolean;
}
const hmac = (k: string | Buffer, s: string) => createHmac('sha256', k).update(s).digest();
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex');
const enc = (s: string) =>
  encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const NAMED: Record<string, string> = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
const text = (xml: string, tag: string) =>
  new RegExp(`<${tag}>([^<]*)</${tag}>`)
    .exec(xml)?.[1]
    .replace(/&(?:(lt|gt|quot|apos|amp)|#(\d+));/g, (_, n, d) =>
      n ? NAMED[n] : String.fromCodePoint(+d),
    ) ?? '';
const etag = (s: string | null) => {
  const sum = (s ?? '').replaceAll('"', '');
  return /^[0-9a-f]{32}$/.test(sum) ? { sum } : {};
};
const EMPTY = sha('');
const LATER = 'The bucket does not answer. Try again later';
const MAY_NOT = 'The key may not read and write in this bucket';

/** The headers with the signature added. Everything passed in is signed, so nothing in here may be changed on the way. accept-encoding is added afterwards, because Cloudflare rewrites it. */
export function sign(o: {
  method: string;
  url: string;
  headers?: Record<string, string>;
  hash: string;
  keyId: string;
  secret: string;
  region: string;
  at?: Date;
}): Record<string, string> {
  const u = new URL(o.url);
  const time = (o.at ?? new Date()).toISOString().replace(/[-:]|\.\d+/g, '');
  const day = time.slice(0, 8);
  const scope = `${day}/${o.region}/s3/aws4_request`;
  const h: Record<string, string> = {
    ...o.headers,
    host: u.host,
    'x-amz-content-sha256': o.hash,
    'x-amz-date': time,
  };
  const names = Object.keys(h).sort();
  const asked = [
    o.method,
    u.pathname,
    u.search.slice(1),
    ...names.map(k => `${k}:${h[k].trim()}`),
    '',
    names.join(';'),
    o.hash,
  ].join('\n');
  const signature = hmac(
    [day, o.region, 's3', 'aws4_request'].reduce<string | Buffer>(
      (k, s) => hmac(k, s),
      'AWS4' + o.secret,
    ),
    ['AWS4-HMAC-SHA256', time, scope, sha(asked)].join('\n'),
  ).toString('hex');
  delete h.host;
  return {
    ...h,
    authorization: `AWS4-HMAC-SHA256 Credential=${o.keyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`,
  };
}
/** Size and checksums of what is about to be sent. A file is read once for this and once more while it is sent, so it never has to fit in memory. */
async function measure(
  b: Body,
): Promise<{ body: Buffer | Blob; bytes: number; hash: string; sum: string }> {
  if (Buffer.isBuffer(b)) {
    return {
      body: b,
      bytes: b.length,
      hash: sha(b),
      sum: createHash('md5').update(b).digest('hex'),
    };
  }
  const s = createHash('sha256');
  const m = createHash('md5');
  let bytes = 0;
  for await (const c of createReadStream(b.file)) {
    s.update(c);
    m.update(c);
    bytes += c.length;
  }
  return { body: await openAsBlob(b.file), bytes, hash: s.digest('hex'), sum: m.digest('hex') };
}
const base64 = (hex: string) => Buffer.from(hex, 'hex').toString('base64');

/** All waits are divided by this. Tests are in a hurry. */
export const pace = { by: 1 };
export class S3 implements Files {
  kind = 'bucket' as const;
  name: string;
  b: Bucket;
  #region: string;
  #pre: string;
  #bad = 0;
  constructor(b: Bucket) {
    this.b = b;
    const host = new URL(b.endpoint).hostname;
    this.name = /\.r2\.cloudflarestorage\.com$/.test(host)
      ? 'R2'
      : /\.backblazeb2\.com$/.test(host)
        ? 'Backblaze'
        : 'S3';
    const pre = (b.prefix ?? '').replace(/^\/+|\/+$/g, '');
    this.#region = b.region || 'auto';
    this.#pre = pre && safe(pre) + '/';
  }
  #url(key: string, q: Record<string, string> = {}) {
    const u = new URL(this.b.endpoint);
    const path = key.split('/').map(enc).join('/');
    const search = Object.entries(q)
      .map(([k, v]) => `${enc(k)}=${enc(v)}`)
      .sort()
      .join('&');
    return `${u.protocol}//${this.b.pathStyle === false ? `${this.b.bucket}.${u.host}/` : `${u.host}/${enc(this.b.bucket)}${key && '/'}`}${path}${search && '?' + search}`;
  }
  #at(key: string) {
    return this.#url(this.#pre + safe(key));
  }
  /** One call, made again while that is worth it: none of the calls here does harm when it arrives twice. `use` reads the answer, which is only ever fine or a 404. As long as it calls `alive`, the clock starts over. */
  async #ask<T>(
    method: string,
    url: string,
    o: { headers?: Record<string, string>; body?: Buffer | Blob; hash?: string; bytes?: number },
    use: (r: Response, alive: () => void) => Promise<T>,
  ): Promise<T> {
    const start = Date.now();
    const calm = start > this.#bad; // out of reach a moment ago: one short try, so that a page full of pictures does not wait for each of them
    for (let n = 0; ; n++) {
      const stop = new AbortController();
      const clock = setTimeout(
        () => stop.abort(),
        ((calm ? 15_000 : 5000) + (o.bytes ?? 0) / 200) / pace.by,
      );
      let away: Away;
      let again = true;
      try {
        const r = await fetch(url, {
          method,
          headers: {
            ...sign({
              method,
              url,
              headers: o.headers,
              hash: o.hash ?? EMPTY,
              region: this.#region,
              keyId: this.b.keyId,
              secret: this.b.secret,
            }),
            'accept-encoding': 'identity',
          },
          body: o.body as BodyInit | undefined,
          redirect: 'manual',
          signal: stop.signal,
        });
        const said = r.ok || method === 'HEAD' ? '' : await r.text();
        const code = text(said, 'Code');
        if (r.ok || (r.status === 404 && code !== 'NoSuchBucket')) {
          const v = await use(r, () => clock.refresh());
          this.#bad = 0;
          return v;
        }
        [away, again] = this.#why(r.status, code, said);
      } catch (e: any) {
        if (e instanceof Away) {
          throw e;
        }
        away = new Away(LATER, String(e?.cause?.code ?? e?.cause?.message ?? e?.message ?? e));
      } finally {
        clearTimeout(clock);
      }
      if (!again) {
        throw away;
      }
      if (!calm || n >= 3 || Date.now() - start > 12_000 / pace.by) {
        this.#bad = Date.now() + 10_000 / pace.by;
        throw away;
      }
      await new Promise(ok =>
        setTimeout(ok, (250 * 3 ** n * (0.7 + Math.random() * 0.6)) / pace.by),
      );
    }
  }
  /** What went wrong, in words for the person, and whether another try can help. */
  #why(status: number, code: string, said: string): [Away, boolean] {
    const tell = (m: string, again = false): [Away, boolean] => [
      new Away(m, `${status} ${code}`.trim()),
      again,
    ];
    const region = text(said, 'Region');
    // BadDigest: the bytes were hurt on the way, so they are sent once more
    if (
      status >= 500 ||
      status === 429 ||
      status === 408 ||
      ['BadDigest', 'XAmzContentSHA256Mismatch', 'RequestTimeout'].includes(code)
    ) {
      return tell(LATER, true);
    }
    if (code === 'NoSuchBucket') {
      return tell(`There is no bucket called ${this.b.bucket}`);
    }
    if (code === 'RequestTimeTooSkewed') {
      return tell('The clock of this server is wrong');
    }
    if (region && region !== this.#region) {
      return tell(`The bucket is in another region. Set S3_REGION=${region}`);
    }
    if (
      status === 401 ||
      ['InvalidAccessKeyId', 'SignatureDoesNotMatch', 'AuthorizationHeaderMalformed'].includes(
        code,
      ) ||
      (code === 'InvalidArgument' && /credential/i.test(said)) /* R2, for a key that is not one */
    ) {
      return tell('The bucket did not accept the key');
    }
    return tell(status === 403 ? MAY_NOT : `The bucket refused this: ${code || status}`);
  }

  async put(key: string, body: Body, type = typeOf(key)) {
    const m = await measure(body); // the service compares the MD5 with what arrived before it keeps anything
    return this.#ask(
      'PUT',
      this.#at(key),
      {
        headers: { 'content-md5': base64(m.sum), 'content-type': type },
        body: m.body,
        hash: m.hash,
        bytes: m.bytes,
      },
      async r => {
        if (!r.ok) {
          throw new Away('The bucket refused this: 404');
        }
        await r.arrayBuffer();
        return { bytes: m.bytes, sum: m.sum };
      },
    );
  }
  async get(key: string): Promise<Buffer | null> {
    return this.#ask('GET', this.#at(key), {}, async (r, alive) => {
      if (!r.ok) {
        return null;
      }
      const parts: Uint8Array[] = [];
      for await (const c of r.body ?? []) {
        alive();
        parts.push(c);
      }
      const b = Buffer.concat(parts);
      const n = r.headers.get('content-length');
      if (n !== null && +n !== b.length) {
        throw new Error('cut short');
      }
      return b;
    });
  }
  async open(key: string, span?: Span) {
    return this.#ask(
      'GET',
      this.#at(key),
      { headers: span && { range: `bytes=${span.from}-${span.to}` } },
      async r => {
        if (!r.ok) {
          return null;
        }
        if (span && r.status !== 206) {
          await r.body?.cancel();
          throw new Away('The bucket refused this: Range');
        }
        return {
          stream: r.body ? Readable.fromWeb(r.body as any) : Readable.from([]),
          bytes: +(r.headers.get('content-length') ?? 0),
        };
      },
    );
  }
  async head(key: string): Promise<Obj | null> {
    return this.#ask('HEAD', this.#at(key), {}, async r =>
      r.ok
        ? {
            key,
            bytes: +(r.headers.get('content-length') ?? 0),
            at: Date.parse(r.headers.get('last-modified') ?? '') || 0,
            ...etag(r.headers.get('etag')),
          }
        : null,
    );
  }
  async remove(keys: string[]) {
    if (keys.length === 1) {
      return this.#ask('DELETE', this.#at(keys[0]), {}, async r => {
        if (r.ok) {
          await r.arrayBuffer();
        }
      });
    }
    for (let i = 0; i < keys.length; i += 1000) {
      const body = Buffer.from(
        `<?xml version="1.0" encoding="UTF-8"?><Delete xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Quiet>true</Quiet>${keys
          .slice(i, i + 1000)
          .map(
            k =>
              `<Object><Key>${this.#pre + safe(k) /* nothing in it that XML minds */}</Key></Object>`,
          )
          .join('')}</Delete>`,
      );
      const m = await measure(body);
      // the answer is 200 even when some of them could not be deleted
      await this.#ask(
        'POST',
        this.#url('', { delete: '' }),
        {
          headers: { 'content-md5': base64(m.sum), 'content-type': 'application/xml' },
          body,
          hash: m.hash,
        },
        async r => {
          const t = r.ok ? await r.text() : '';
          if (t.includes('<Error>')) {
            throw text(t, 'Code') === 'AccessDenied'
              ? new Away(MAY_NOT, 'delete')
              : new Error(text(t, 'Code'));
          }
        },
      );
    }
  }
  async list(prefix: string): Promise<Obj[]> {
    const out: Obj[] = [];
    let next = '';
    do {
      const t = await this.#ask(
        'GET',
        this.#url('', {
          'list-type': '2',
          prefix: this.#pre + prefix,
          ...(next && { 'continuation-token': next }),
        }),
        {},
        r => (r.ok ? r.text() : Promise.reject(new Away('The bucket refused this: list'))),
      );
      for (const [, c] of t.matchAll(/<Contents>(.*?)<\/Contents>/gs)) {
        out.push({
          key: text(c, 'Key').slice(this.#pre.length),
          bytes: +text(c, 'Size'),
          at: Date.parse(text(c, 'LastModified')) || 0,
          ...etag(text(c, 'ETag')),
        });
      }
      next = text(t, 'IsTruncated') === 'true' ? text(t, 'NextContinuationToken') : '';
    } while (next);
    return out;
  }
  async copy(from: string, to: string) {
    await this.#ask(
      'PUT',
      this.#at(to),
      {
        headers: {
          'x-amz-copy-source':
            '/' + [this.b.bucket, ...(this.#pre + safe(from)).split('/')].map(enc).join('/'),
        },
      },
      async r => {
        if (!r.ok) {
          throw new Away('That file is gone', from);
        }
        const t = await r.text();
        if (t.includes('<Error>')) {
          throw new Error(text(t, 'Code')); /* also said with a 200 */
        }
      },
    );
  }
}

const NEED = ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'];
/** The bucket from the environment, or null when there is none. Half a set-up stops the start: otherwise pictures would quietly land on the disk. */
export function bucketFrom(env: Record<string, string | undefined> = process.env): S3 | null {
  const v = (k: string) => env[k]?.trim() ?? '';
  const gone = NEED.filter(k => !v(k));
  const bucket = v('S3_BUCKET');
  if (gone.length === NEED.length) {
    return null;
  }
  if (gone.length) {
    throw new Error(
      `${gone.join(', ')} ${gone.length > 1 ? 'are' : 'is'} missing. A bucket needs ${NEED.join(', ')}.`,
    );
  }
  let u: URL;
  try {
    u = new URL(
      /^https?:\/\//i.test(v('S3_ENDPOINT')) ? v('S3_ENDPOINT') : 'https://' + v('S3_ENDPOINT'),
    );
  } catch {
    throw new Error(
      'S3_ENDPOINT is not an address. For R2 it looks like https://<account id>.r2.cloudflarestorage.com',
    );
  }
  if (!['/', `/${bucket}`, `/${bucket}/`].includes(u.pathname)) {
    throw new Error(
      'S3_ENDPOINT must end after the host name. The name of the bucket goes in S3_BUCKET.',
    ); // Cloudflare shows the address with the bucket at its end
  }
  const style = v('S3_FORCE_PATH_STYLE');
  const aws = /\.amazonaws\.com$/.test(u.hostname);
  return new S3({
    endpoint: u.origin,
    bucket,
    keyId: v('S3_ACCESS_KEY_ID'),
    secret: v('S3_SECRET_ACCESS_KEY'),
    region: v('S3_REGION') || 'auto',
    prefix: v('S3_PREFIX'),
    pathStyle: style ? !/^(0|false|no)$/i.test(style) : !aws || bucket.includes('.'),
  });
}
