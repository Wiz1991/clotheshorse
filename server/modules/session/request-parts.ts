// What Better Auth needs to know of a request, and its cookies on the way back.
import type { Req } from '../../core/context.ts';

// the origin is for a proxy that TRUST_PROXY was not set for
export const isHttps = (request: Req) =>
  request.protocol === 'https' || /^https:/i.test(request.headers.origin ?? '');
export const originOf = (request: Req) =>
  `${isHttps(request) ? 'https' : 'http'}://${request.host}`;

export function headersOf(request: Req): Headers {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (value === undefined) {
      continue;
    }
    for (const one of [value].flat()) {
      headers.append(name, one);
    }
  }
  return headers;
}

/** The cookies Better Auth sets, marked for https when that is in use. */
export const cookiesFrom = (request: Req, headers: Headers) =>
  headers.getSetCookie().map(cookie => (isHttps(request) ? cookie + '; Secure' : cookie));
