// Requests as somebody with a cookie of their own: a person, a tablet, or a stranger without one. For tests with more than the one signed-in owner of startDresser().
import type { InjectOptions } from 'fastify';
import type { Dresser } from '../../server/core/context.ts';
import type { State } from '../../shared/types.ts';

export interface RequestOptions {
  headers?: Record<string, string>;
  /** The address the request comes from. */
  ip?: string;
}
export interface Reply {
  status: number;
  /** What came back as JSON, or null when it was something else. */
  body: any;
  text: string;
  headers: Record<string, unknown>;
  /** The whole Set-Cookie lines. */
  cookies: string[];
}

export async function send(
  server: Dresser,
  method: string,
  url: string,
  options: RequestOptions & { body?: unknown } = {},
): Promise<Reply> {
  const response = await server.app.inject({
    method: method as InjectOptions['method'],
    url,
    remoteAddress: options.ip,
    headers: { 'x-dresser': '1', ...options.headers },
    ...(options.body !== undefined && { payload: options.body as InjectOptions['payload'] }),
  });
  return {
    status: response.statusCode,
    body: jsonOrNull(response.body),
    text: response.body,
    headers: response.headers,
    cookies: [response.headers['set-cookie'] ?? []].flat(),
  };
}

function jsonOrNull(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export type Client = ReturnType<typeof clientWith>;

/** Somebody who sends this cookie with everything. `server` is asked each time, so that a client outlives a restart. */
export function clientWith(cookie: string, server: () => Dresser) {
  const request = (method: string, url: string, body?: unknown, options: RequestOptions = {}) =>
    send(server(), method, url, {
      ...options,
      body,
      headers: { ...(cookie && { cookie }), ...options.headers },
    });
  return {
    cookie,
    request,
    get: (url: string, options?: RequestOptions) => request('GET', url, undefined, options),
    post: (url: string, body?: unknown, options?: RequestOptions) =>
      request('POST', url, body, options),
    patch: (url: string, body: unknown) => request('PATCH', url, body),
    delete: (url: string) => request('DELETE', url),
    state: async (): Promise<State> => (await request('GET', '/api/state')).body,
  };
}

/** The part of a Set-Cookie line that is sent back. */
export const cookieIn = (line: string) => line.split(';')[0];
