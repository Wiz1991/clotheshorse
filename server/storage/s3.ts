// A bucket at any service that speaks S3: Cloudflare R2, AWS, MinIO, Backblaze. Only the calls Dresser needs, signed here (s3-sign.ts) and sent with fetch.
// The official client does the same with 26 packages and 19 MB. What this one leaves out is uploads in parts, so one file can have 5 GB at most.
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import { md5 } from './disk.ts';
import { headOf, MAY_NOT, pageOf, textOf } from './s3-answers.ts';
import { type Bucket, S3Connection } from './s3-connection.ts';
import { encode, sha256 } from './s3-sign.ts';
import { base64, measure } from './s3-upload.ts';
import {
  Away,
  type Content,
  type Files,
  type Span,
  type StoredFile,
  safeKey,
  typeOf,
} from './storage.ts';

const DELETE_AT_ONCE = 1000;

/** What a service is called, for Settings. */
function nameOf(endpoint: string) {
  const host = new URL(endpoint).hostname;
  if (/\.r2\.cloudflarestorage\.com$/.test(host)) {
    return 'R2';
  }
  return /\.backblazeb2\.com$/.test(host) ? 'Backblaze' : 'S3';
}

export class S3 implements Files {
  kind = 'bucket' as const;
  name: string;
  settings: Bucket;
  #connection: S3Connection;
  constructor(settings: Bucket) {
    this.name = nameOf(settings.endpoint);
    this.settings = settings;
    this.#connection = new S3Connection(settings);
  }

  async put(key: string, content: Content, type = typeOf(key)) {
    const upload = await measure(content);
    return this.#connection.ask(
      {
        method: 'PUT',
        url: this.#connection.urlOf(key),
        // the service compares the MD5 with what arrived before it keeps anything
        headers: { 'content-md5': base64(upload.md5), 'content-type': type },
        body: upload.body,
        hash: upload.sha256,
        bytes: upload.bytes,
      },
      async response => {
        if (!response.ok) {
          throw new Away('The bucket refused this: 404');
        }
        await response.arrayBuffer();
        return { bytes: upload.bytes, sum: upload.md5 };
      },
    );
  }

  async get(key: string): Promise<Buffer | null> {
    return this.#connection.ask(
      { method: 'GET', url: this.#connection.urlOf(key) },
      async (response, alive) => {
        if (!response.ok) {
          return null;
        }
        const chunks: Uint8Array[] = [];
        for await (const chunk of response.body ?? []) {
          alive();
          chunks.push(chunk);
        }
        const content = Buffer.concat(chunks);
        const announced = response.headers.get('content-length');
        if (announced !== null && +announced !== content.length) {
          throw new Error('cut short');
        }
        return content;
      },
    );
  }

  async open(key: string, span?: Span) {
    const headers = span && { range: `bytes=${span.from}-${span.to}` };
    return this.#connection.ask(
      { method: 'GET', url: this.#connection.urlOf(key), headers },
      async response => {
        if (!response.ok) {
          return null;
        }
        if (span && response.status !== 206) {
          await response.body?.cancel();
          throw new Away('The bucket refused this: Range');
        }
        return {
          stream: response.body
            ? Readable.fromWeb(response.body as ReadableStream)
            : Readable.from([]),
          bytes: +(response.headers.get('content-length') ?? 0),
        };
      },
    );
  }

  async head(key: string): Promise<StoredFile | null> {
    return this.#connection.ask(
      { method: 'HEAD', url: this.#connection.urlOf(key) },
      async response => (response.ok ? headOf(key, response.headers) : null),
    );
  }

  async remove(keys: string[]) {
    if (keys.length === 1) {
      return this.#removeOne(keys[0]);
    }
    for (let start = 0; start < keys.length; start += DELETE_AT_ONCE) {
      await this.#removeMany(keys.slice(start, start + DELETE_AT_ONCE));
    }
  }
  async #removeOne(key: string) {
    await this.#connection.ask(
      { method: 'DELETE', url: this.#connection.urlOf(key) },
      async response => {
        if (response.ok) {
          await response.arrayBuffer();
        }
      },
    );
  }
  async #removeMany(keys: string[]) {
    // a safe key has nothing in it that XML minds
    const objects = keys.map(
      key => `<Object><Key>${this.#connection.prefix + safeKey(key)}</Key></Object>`,
    );
    const body = Buffer.from(
      `<?xml version="1.0" encoding="UTF-8"?><Delete xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Quiet>true</Quiet>${objects.join('')}</Delete>`,
    );
    await this.#connection.ask(
      {
        method: 'POST',
        url: this.#connection.url('', { delete: '' }),
        headers: { 'content-md5': base64(md5(body)), 'content-type': 'application/xml' },
        body,
        hash: sha256(body),
      },
      async response => {
        // the answer is 200 even when some of them could not be deleted
        const xml = response.ok ? await response.text() : '';
        if (!xml.includes('<Error>')) {
          return;
        }
        const code = textOf(xml, 'Code');
        throw code === 'AccessDenied' ? new Away(MAY_NOT, 'delete') : new Error(code);
      },
    );
  }

  async list(prefix: string): Promise<StoredFile[]> {
    const found: StoredFile[] = [];
    let next = '';
    do {
      const url = this.#connection.url('', {
        'list-type': '2',
        prefix: this.#connection.prefix + prefix,
        ...(next && { 'continuation-token': next }),
      });
      const xml = await this.#connection.ask({ method: 'GET', url }, async response => {
        if (!response.ok) {
          throw new Away('The bucket refused this: list');
        }
        return response.text();
      });
      const page = pageOf(xml);
      for (const file of page.files) {
        found.push({ ...file, key: file.key.slice(this.#connection.prefix.length) });
      }
      next = page.next;
    } while (next);
    return found;
  }

  async copy(from: string, to: string) {
    const source = [this.settings.bucket, ...(this.#connection.prefix + safeKey(from)).split('/')];
    await this.#connection.ask(
      {
        method: 'PUT',
        url: this.#connection.urlOf(to),
        headers: { 'x-amz-copy-source': '/' + source.map(encode).join('/') },
      },
      async response => {
        if (!response.ok) {
          throw new Away('That file is gone', from);
        }
        // an error is also said with a 200
        const xml = await response.text();
        if (xml.includes('<Error>')) {
          throw new Error(textOf(xml, 'Code'));
        }
      },
    );
  }
}
