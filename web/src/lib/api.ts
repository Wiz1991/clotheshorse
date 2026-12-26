import type { ApiError } from '../../../shared/types.ts';
export class ApiFail extends Error {
  code: string;
  status: number;
  constructor(b: ApiError, status: number) {
    super(b.error);
    this.code = b.code;
    this.status = status;
  }
}
/** Whose page this is. Sent along with every change, so a page left open cannot write into the wardrobe of whoever signed in after. */
let who = '';
export const setWho = (w: string) => {
  who = w;
};
export const whose = () => who;
/** A connection that broke, or a wait that was cut short, before all of the answer was here. */
function failOffline(error: unknown): never {
  if ((error as Error).name === 'AbortError') {
    throw error;
  }
  throw new ApiFail({ error: 'No connection', code: 'offline' }, 0);
}
/** JSON in, JSON out. Pass FormData to upload. Errors carry a sentence that can be shown as it is. */
export async function api<T = any>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  url: string,
  body?: unknown,
  signal?: AbortSignal,
  headers?: Record<string, string>,
): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      method,
      signal,
      credentials: 'same-origin',
      headers: {
        ...headers,
        'x-dresser': '1',
        ...(who && method !== 'GET' && { 'x-dresser-who': who }),
        ...(body !== undefined &&
          !(body instanceof FormData) && { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch (error) {
    failOffline(error);
  }
  const isJson = r.headers.get('content-type')?.includes('json');
  const j = isJson ? await r.json().catch(failOffline) : null;
  if (!r.ok) {
    // Dresser always says what is wrong; without a word it was a proxy in front of a server that is away
    const e = new ApiFail(
      j ?? { error: 'The server did not answer properly. Try again in a moment.', code: 'away' },
      r.status,
    );
    if (e.code === 'signed_out' || e.code === 'other_person') {
      window.dispatchEvent(new Event('dresser:signed-out'));
    }
    throw e;
  }
  return j as T;
}
