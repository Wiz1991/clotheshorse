// Sends a stored file to a browser: unchanged ones are not sent again, and a part when only a part is asked for.

import { Readable } from 'node:stream';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Span } from './storage.ts';

/** `etag`: must change when the content does. `load` is only called when something has to be sent. */
export interface Served {
  type: string;
  etag: string;
  load: () => Promise<{ bytes: number; open: (s?: Span) => Promise<Readable | Buffer> }>;
}
/** The part that is asked for. undefined: all of it. null: there is no such part. Several parts at once are answered with all of it, which is allowed. */
export function spanOf(range: string | undefined, bytes: number): Span | undefined | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range?.trim() ?? '');
  if (!m || (!m[1] && !m[2])) {
    return undefined;
  }
  const from = m[1] ? +m[1] : Math.max(0, bytes - +m[2]);
  const to = m[1] && m[2] ? Math.min(+m[2], bytes - 1) : bytes - 1;
  if (m[1] && m[2] && +m[2] < +m[1]) {
    return undefined;
  }
  return from >= bytes || (!m[1] && !+m[2]) ? null : { from, to };
}
export async function serve(
  req: FastifyRequest,
  reply: FastifyReply,
  f: Served,
  headers: Record<string, string> = {},
) {
  const tag = `"${f.etag}"`;
  const h = req.headers;
  const known = (h['if-none-match'] ?? '')
    .split(',')
    .some(t => t.trim().replace(/^W\//, '') === tag);
  // the headers come last: an error must not be kept for a year
  if (known) {
    return reply
      .headers({ ...headers, etag: tag })
      .code(304)
      .send();
  }
  const { bytes, open } = await f.load();
  const span = spanOf(h['if-range'] && h['if-range'] !== tag ? undefined : h.range, bytes);
  if (span === null) {
    return reply.header('content-range', `bytes */${bytes}`).code(416).send();
  }
  const body = req.method === 'HEAD' ? Readable.from([]) : await open(span);
  reply
    .headers({
      ...headers,
      etag: tag,
      'accept-ranges': 'bytes',
      'content-type': f.type,
      'content-length': span ? span.to - span.from + 1 : bytes,
      ...(span && { 'content-range': `bytes ${span.from}-${span.to}/${bytes}` }),
    })
    .code(span ? 206 : 200);
  return reply.send(body);
}
