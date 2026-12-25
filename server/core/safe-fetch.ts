// Fetching addresses that came from a person, an email or a web page. Public http(s) only: never this server, the home network or cloud metadata.

import type { Readable } from 'node:stream';
import { CookieJar } from 'tough-cookie';
import { Agent, interceptors, request } from 'undici';
import { decodeAddress } from './decode-address.ts';
import { publicAddressesOf, publicLookup } from './network-address.ts';
import { Fail } from './store.ts';

export interface Fetched {
  status: number;
  type: string;
  body: Buffer;
  url: string;
}
interface FetchOptions {
  /** The most bytes it may have, unpacked. */
  max?: number;
  timeout?: number;
  accept?: string;
  headers?: Record<string, string>;
}
/** One answer. With a `location` it points somewhere else. */
interface Answer {
  status: number;
  type: string;
  body: Buffer;
  location?: string;
  cookies: string[];
}

const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36 Dresser/1.0';
const ACCEPT =
  'text/html,application/xhtml+xml,application/json;q=0.9,image/webp,image/*;q=0.8,*/*;q=0.7';
const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT = 15_000;
const MAX_REQUESTS = 7;

/** Checks the form of an address and returns it without fragment. */
export function webUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Fail(400, 'bad_url', 'That is not a web address.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Fail(400, 'bad_url', 'Only http and https addresses can be opened.');
  }
  url.hash = '';
  return url;
}

export async function safeFetch(address: string, options: FetchOptions = {}): Promise<Fetched> {
  const stop = AbortSignal.timeout(options.timeout ?? TIMEOUT);
  // some shops redirect in circles without them
  const cookies = new CookieJar();
  let url = webUrl(address);
  const firstOrigin = url.origin;
  const authorization = basicAuthOf(url);
  try {
    for (let turn = 0; turn < MAX_REQUESTS; turn++) {
      url.username = '';
      url.password = '';
      const cookie = await cookies.getCookieString(url.href);
      const answer = await fetchOnce(url, stop, options.max ?? MAX_BYTES, {
        'user-agent': USER_AGENT,
        accept: options.accept ?? ACCEPT,
        'accept-language': 'en-GB,en;q=0.9',
        'accept-encoding': 'gzip, deflate, br, zstd',
        // a key is for the server it was sent to, not for where that one points
        ...(url.origin === firstOrigin && {
          ...options.headers,
          ...(authorization && { authorization }),
        }),
        ...(cookie && { cookie }),
      });
      for (const each of answer.cookies) {
        await cookies.setCookie(each, url.href, { ignoreError: true });
      }
      if (!answer.location) {
        return { status: answer.status, type: answer.type, body: answer.body, url: url.href };
      }
      url = webUrl(new URL(answer.location, url).href);
    }
  } catch (error) {
    if (error instanceof Fail) {
      throw error;
    }
    if (stop.aborted) {
      throw new Fail(504, 'timeout', `${url.host} took too long to answer.`);
    }
    throw new Fail(502, 'unreachable', `${url.host} could not be reached.`);
  }
  throw new Fail(502, 'unreachable', `${url.host} kept sending us somewhere else.`);
}

function basicAuthOf(url: URL) {
  if (!url.username) {
    return undefined;
  }
  const signIn = `${decodeAddress(url.username)}:${decodeAddress(url.password)}`;
  return 'Basic ' + Buffer.from(signIn).toString('base64');
}

/** The socket goes to an address that is checked at that moment, so a name cannot change its answer in between. */
const publicOnly = new Agent({
  allowH2: false,
  connect: { lookup: publicLookup },
  pipelining: 0,
}).compose(interceptors.decompress({ skipErrorResponses: false, skipStatusCodes: [204, 304] }));

async function fetchOnce(
  url: URL,
  signal: AbortSignal,
  max: number,
  headers: Record<string, string>,
): Promise<Answer> {
  // an address that is a number is never looked up
  await publicAddressesOf(url.hostname);
  const {
    statusCode: status,
    headers: got,
    body,
  } = await request(url, { dispatcher: publicOnly, signal, headers });
  const answer = {
    status,
    type: String(got['content-type'] ?? ''),
    cookies: [got['set-cookie'] ?? []].flat(),
  };
  if (status >= 300 && status < 400 && got.location) {
    body.destroy().on('error', () => {});
    return { ...answer, body: Buffer.alloc(0), location: String(got.location) };
  }
  return { ...answer, body: await readBody(body, max, Number(got['content-length'] ?? 0)) };
}

async function readBody(body: Readable, max: number, announced: number) {
  const chunks: Buffer[] = [];
  let bytes = announced;
  if (bytes <= max) {
    bytes = 0;
    for await (const chunk of body) {
      bytes += chunk.length;
      if (bytes > max) {
        break;
      }
      chunks.push(chunk);
    }
  }
  if (bytes > max) {
    body.destroy();
    throw new Fail(413, 'too_big', 'That page or picture is too big to read.');
  }
  return Buffer.concat(chunks);
}
