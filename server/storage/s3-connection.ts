// One call to a bucket: its address, the signature, how long to wait for the answer and when to try again.
import { explainRefusal, NO_ANSWER, textOf } from './s3-answers.ts';
import { encode, sha256, sign } from './s3-sign.ts';
import { Away, safeKey } from './storage.ts';

export interface Bucket {
  endpoint: string;
  bucket: string;
  keyId: string;
  secret: string;
  region?: string;
  /** a folder in the bucket, when it is shared with something else */
  prefix?: string;
  /** the bucket in the path (usual), or false: in front of the host */
  pathStyle?: boolean;
}

const NOTHING_SENT = sha256('');

/** All waits are divided by this. Tests are in a hurry. */
export const pace = { by: 1 };
const MAX_TRIES = 4;
const GIVE_UP_AFTER = 12_000;
const STAYS_AWAY_FOR = 10_000;

/** How long to wait before the next try: three times longer each time, and not all at the same moment. */
const pauseAfter = (tries: number) => 250 * 3 ** (tries - 1) * (0.7 + Math.random() * 0.6);
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms / pace.by));

interface Call {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: Buffer | Blob;
  /** SHA-256 of the body */
  hash?: string;
  bytes?: number;
}
/** Reads the answer, which is only ever fine or a 404. As long as it calls `alive`, the clock starts over. */
type Use<T> = (response: Response, alive: () => void) => Promise<T>;
type Outcome<T> = { value: T } | { error: Away; canRetry: boolean };

export class S3Connection {
  settings: Bucket;
  /** The folder in the bucket, with a slash at its end, or nothing. */
  prefix: string;
  #region: string;
  /** Until then it counts as out of reach. */
  #awayUntil = 0;
  constructor(settings: Bucket) {
    this.settings = settings;
    this.#region = settings.region || 'auto';
    const folder = (settings.prefix ?? '').replace(/^\/+|\/+$/g, '');
    this.prefix = folder && safeKey(folder) + '/';
  }

  /** `path` is empty for what concerns the bucket itself, such as a list. */
  url(path: string, query: Record<string, string> = {}) {
    const { endpoint, bucket, pathStyle } = this.settings;
    const { protocol, host } = new URL(endpoint);
    const encodedPath = path.split('/').map(encode).join('/');
    const search = Object.entries(query)
      .map(([name, value]) => `${encode(name)}=${encode(value)}`)
      .sort()
      .join('&');
    const base =
      pathStyle === false ? `${bucket}.${host}/` : `${host}/${encode(bucket)}${path && '/'}`;
    return `${protocol}//${base}${encodedPath}${search && '?' + search}`;
  }
  urlOf(key: string) {
    return this.url(this.prefix + safeKey(key));
  }

  /** One call, made again while that is worth it: none of the calls here does harm when it arrives twice. */
  async ask<T>(call: Call, use: Use<T>): Promise<T> {
    const start = Date.now();
    // out of reach a moment ago: one short try, so that a page full of pictures does not wait for each of them
    const wasAway = start <= this.#awayUntil;
    for (let tries = 1; ; tries++) {
      const outcome = await this.#try(call, use, wasAway ? 5000 : 15_000);
      if ('value' in outcome) {
        return outcome.value;
      }
      if (!outcome.canRetry) {
        throw outcome.error;
      }
      if (wasAway || tries >= MAX_TRIES || Date.now() - start > GIVE_UP_AFTER / pace.by) {
        this.#awayUntil = Date.now() + STAYS_AWAY_FOR / pace.by;
        throw outcome.error;
      }
      await pause(pauseAfter(tries));
    }
  }

  async #try<T>(call: Call, use: Use<T>, patience: number): Promise<Outcome<T>> {
    const stop = new AbortController();
    const clock = setTimeout(() => stop.abort(), (patience + (call.bytes ?? 0) / 200) / pace.by);
    try {
      const response = await this.#send(call, stop.signal);
      const xml = response.ok || call.method === 'HEAD' ? '' : await response.text();
      const code = textOf(xml, 'Code');
      const isMissingFile = response.status === 404 && code !== 'NoSuchBucket';
      if (!response.ok && !isMissingFile) {
        const { bucket } = this.settings;
        return explainRefusal(
          { status: response.status, code, xml },
          { bucket, region: this.#region },
        );
      }
      const value = await use(response, () => clock.refresh());
      this.#awayUntil = 0;
      return { value };
    } catch (error: any) {
      if (error instanceof Away) {
        throw error;
      }
      const why = error?.cause?.code ?? error?.cause?.message ?? error?.message ?? error;
      return { error: new Away(NO_ANSWER, String(why)), canRetry: true };
    } finally {
      clearTimeout(clock);
    }
  }

  #send({ method, url, headers, body, hash = NOTHING_SENT }: Call, signal: AbortSignal) {
    const { keyId, secret } = this.settings;
    const signed = sign({ method, url, headers, hash, region: this.#region, keyId, secret });
    return fetch(url, {
      method,
      headers: { ...signed, 'accept-encoding': 'identity' },
      body: body as BodyInit | undefined,
      redirect: 'manual',
      signal,
    });
  }
}
