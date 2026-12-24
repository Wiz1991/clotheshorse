// Sends a stored file to a browser: unchanged ones are not sent again, and a part when only a part is asked for.
import { Readable } from 'node:stream';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Span } from './storage.ts';

export interface Served {
  type: string;
  /** Must change when the content does. */
  etag: string;
  /** Only called when something has to be sent. */
  load: () => Promise<{ bytes: number; open: (span?: Span) => Promise<Readable | Buffer> }>;
}

/** The part that is asked for. undefined: all of it. null: there is no such part. Several parts at once are answered with all of it, which is allowed. */
export function spanOf(range: string | undefined, bytes: number): Span | undefined | null {
  const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(range?.trim() ?? '') ?? [];
  if (!first && !last) {
    return undefined;
  }
  const end = bytes - 1;
  if (!first) {
    // "-5" means the last five bytes
    const from = Math.max(0, bytes - +last);
    return from >= bytes ? null : { from, to: end };
  }
  if (last && +last < +first) {
    return undefined;
  }
  return +first >= bytes ? null : { from: +first, to: last ? Math.min(+last, end) : end };
}

const isKnown = (ifNoneMatch: string | undefined, tag: string) =>
  (ifNoneMatch ?? '').split(',').some(known => known.trim().replace(/^W\//, '') === tag);

export async function serve(
  request: FastifyRequest,
  reply: FastifyReply,
  served: Served,
  headers: Record<string, string> = {},
) {
  const tag = `"${served.etag}"`;
  const asked = request.headers;
  if (isKnown(asked['if-none-match'], tag)) {
    return reply
      .headers({ ...headers, etag: tag })
      .code(304)
      .send();
  }

  const { bytes, open } = await served.load();
  const hasOtherVersion = !!asked['if-range'] && asked['if-range'] !== tag;
  const span = spanOf(hasOtherVersion ? undefined : asked.range, bytes);
  if (span === null) {
    return reply.header('content-range', `bytes */${bytes}`).code(416).send();
  }

  // the headers come last: an error must not be kept for a year
  const body = request.method === 'HEAD' ? Readable.from([]) : await open(span);
  reply
    .headers({
      ...headers,
      etag: tag,
      'accept-ranges': 'bytes',
      'content-type': served.type,
      'content-length': span ? span.to - span.from + 1 : bytes,
      ...(span && { 'content-range': `bytes ${span.from}-${span.to}/${bytes}` }),
    })
    .code(span ? 206 : 200);
  return reply.send(body);
}
