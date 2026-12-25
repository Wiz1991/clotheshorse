// A bucket at any service that speaks S3: Cloudflare R2, AWS, MinIO, Backblaze.

import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  paginateListObjectsV2,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { ConfiguredRetryStrategy } from '@smithy/core/retry';
import { NodeHttpHandler } from '@smithy/node-http-handler';
import pMap from 'p-map';
import { checksumOf, md5 } from './disk.ts';
import {
  Away,
  type Content,
  type Files,
  type Span,
  type StoredFile,
  safeKey,
  typeOf,
} from './storage.ts';

export interface Bucket {
  endpoint: string;
  bucket: string;
  keyId: string;
  secret: string;
  region: string;
  /** a folder in the bucket, when it is shared with something else */
  prefix?: string;
  /** the bucket in the path (usual), or false: in front of the host */
  pathStyle?: boolean;
}

/** In milliseconds. Shorter in tests. */
export const patience = { connect: 5000, silence: 15_000, pause: 250 };
const MAX_TRIES = 4;
/** After a failure each call is tried once for this long, so that a page full of pictures does not wait for every one of them. */
const STAYS_AWAY_FOR = 10_000;

const isMissing = (error: unknown) =>
  error instanceof S3ServiceException &&
  error.$metadata.httpStatusCode === 404 &&
  error.name !== 'NoSuchBucket';

/** The MD5 of a file, when that is what its ETag holds. */
function sumFrom(etag = '') {
  const sum = etag.replaceAll('"', '');
  return /^[0-9a-f]{32}$/.test(sum) ? { sum } : {};
}

/** What a service is called, for Settings. */
function nameOf(endpoint: string) {
  const host = new URL(endpoint).hostname;
  if (host.endsWith('.r2.cloudflarestorage.com')) {
    return 'R2';
  }
  return host.endsWith('.backblazeb2.com') ? 'Backblaze' : 'S3';
}

export class S3 implements Files {
  kind = 'bucket' as const;
  name: string;
  settings: Bucket;
  #client: S3Client;
  #prefix: string;
  #awayUntil = 0;

  constructor(settings: Bucket) {
    this.name = nameOf(settings.endpoint);
    this.settings = settings;
    const folder = (settings.prefix ?? '').replace(/^\/+|\/+$/g, '');
    this.#prefix = folder && `${safeKey(folder)}/`;
    this.#client = new S3Client({
      endpoint: settings.endpoint,
      region: settings.region,
      forcePathStyle: settings.pathStyle !== false,
      credentials: { accessKeyId: settings.keyId, secretAccessKey: settings.secret },
      // the newer checksums are not known everywhere; uploads carry an MD5 instead
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      retryStrategy: new ConfiguredRetryStrategy(
        async () => (Date.now() < this.#awayUntil ? 1 : MAX_TRIES),
        attempt => patience.pause * 3 ** attempt * (0.7 + Math.random() * 0.6),
      ),
      requestHandler: new NodeHttpHandler({
        connectionTimeout: patience.connect,
        socketTimeout: patience.silence,
      }),
    });
  }

  #at(key: string) {
    return { Bucket: this.settings.bucket, Key: this.#prefix + safeKey(key) };
  }

  async #ask<T>(call: () => Promise<T>): Promise<T> {
    try {
      const answer = await call();
      this.#awayUntil = 0;
      return answer;
    } catch (error) {
      if (isMissing(error)) {
        throw error;
      }
      const away = this.#explain(error);
      if (away.message === NO_ANSWER) {
        this.#awayUntil = Date.now() + STAYS_AWAY_FOR;
      }
      throw away;
    }
  }
  /** Null when there is no such file. */
  #find<T>(call: () => Promise<T>): Promise<T | null> {
    return this.#ask(call).catch(error => {
      if (isMissing(error)) {
        return null;
      }
      throw error;
    });
  }

  async put(key: string, content: Content, type = typeOf(key)) {
    const place = this.#at(key);
    const isBuffer = Buffer.isBuffer(content);
    const sent = isBuffer
      ? { bytes: content.length, sum: md5(content) }
      : await checksumOf(content.file);
    await this.#ask(() =>
      this.#client.send(
        new PutObjectCommand({
          ...place,
          Body: isBuffer ? content : createReadStream(content.file),
          ContentLength: sent.bytes,
          ContentType: type,
          // the service compares it with what arrived before it keeps anything
          ContentMD5: Buffer.from(sent.sum, 'hex').toString('base64'),
        }),
      ),
    );
    return sent;
  }

  async get(key: string) {
    const command = new GetObjectCommand(this.#at(key));
    return this.#find(async () => {
      const { Body } = await this.#client.send(command);
      return Buffer.from(await Body!.transformToByteArray());
    });
  }

  async open(key: string, span?: Span) {
    const Range = span && `bytes=${span.from}-${span.to}`;
    const command = new GetObjectCommand({ ...this.#at(key), Range });
    const found = await this.#find(() => this.#client.send(command));
    if (span && found && !found.ContentRange) {
      (found.Body as Readable).destroy();
      throw new Away('The bucket refused this: Range');
    }
    return found && { stream: found.Body as Readable, bytes: found.ContentLength ?? 0 };
  }

  async head(key: string): Promise<StoredFile | null> {
    const command = new HeadObjectCommand(this.#at(key));
    const found = await this.#find(() => this.#client.send(command));
    return (
      found && {
        key,
        bytes: found.ContentLength ?? 0,
        at: found.LastModified?.getTime() ?? 0,
        ...sumFrom(found.ETag),
      }
    );
  }

  /** One by one: deleting many with one call needs a checksum that not every service knows. */
  async remove(keys: string[]) {
    const commands = keys.map(key => new DeleteObjectCommand(this.#at(key)));
    await pMap(commands, command => this.#find(() => this.#client.send(command)), {
      concurrency: 16,
    });
  }

  async list(prefix: string) {
    return this.#ask(async () => {
      const found: StoredFile[] = [];
      const pages = paginateListObjectsV2(
        { client: this.#client },
        { Bucket: this.settings.bucket, Prefix: this.#prefix + prefix },
      );
      for await (const { Contents = [] } of pages) {
        for (const file of Contents) {
          found.push({
            key: file.Key!.slice(this.#prefix.length),
            bytes: file.Size ?? 0,
            at: file.LastModified?.getTime() ?? 0,
            ...sumFrom(file.ETag),
          });
        }
      }
      return found;
    });
  }

  async copy(from: string, to: string) {
    const source = this.#at(from);
    const command = new CopyObjectCommand({
      ...this.#at(to),
      CopySource: `/${source.Bucket}/${source.Key}`,
    });
    const copied = await this.#find(() => this.#client.send(command));
    if (!copied) {
      throw new Away('That file is gone', from);
    }
  }

  /** What went wrong, in words for the person. */
  #explain(error: any): Away {
    const status: number = error?.$metadata?.httpStatusCode ?? 0;
    const code: string = error?.name ?? '';
    const because = (message: string) =>
      new Away(message, `${status || ''} ${code} ${error?.message ?? ''}`.trim());
    if (!(error instanceof S3ServiceException) || status >= 500 || [408, 429].includes(status)) {
      return because(NO_ANSWER);
    }
    if (code === 'NoSuchBucket') {
      return because(`There is no bucket called ${this.settings.bucket}`);
    }
    if (code === 'RequestTimeTooSkewed') {
      return because('The clock of this server is wrong');
    }
    const { Region } = error as { Region?: string };
    if (Region && Region !== this.settings.region) {
      return because(`The bucket is in another region. Set S3_REGION=${Region}`);
    }
    if (status === 401 || WRONG_KEY.includes(code) || /credential/i.test(error.message)) {
      return because('The bucket did not accept the key');
    }
    return because(
      status === 403
        ? 'The key may not read and write in this bucket'
        : `The bucket refused this: ${code || status}`,
    );
  }
}

const NO_ANSWER = 'The bucket does not answer. Try again later';
const WRONG_KEY = ['InvalidAccessKeyId', 'SignatureDoesNotMatch', 'AuthorizationHeaderMalformed'];
