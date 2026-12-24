// Fetching addresses that came from a person, an email or a web page. Public http(s) only: never this server, the home network or cloud metadata.
import http from 'node:http';
import https from 'node:https';
import type { LookupFunction } from 'node:net';
import type { Readable } from 'node:stream';
import {
  createBrotliDecompress,
  createGunzip,
  createInflate,
  createZstdDecompress,
} from 'node:zlib';
import { answerLookup, publicAddressesOf } from './network-address.ts';
import { Fail } from './store.ts';

export { isPublic, privateOk, publicLookup } from './network-address.ts';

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
  const cookies = new CookieJar();
  let url = webUrl(address);
  const firstOrigin = url.origin;
  const authorization = basicAuthOf(url);
  try {
    for (let request = 0; request < MAX_REQUESTS; request++) {
      url.username = '';
      url.password = '';
      const cookie = cookies.headerFor(url.host);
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
      cookies.keep(url.host, answer.cookies);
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
  const signIn = `${decodeURIComponent(url.username)}:${decodeURIComponent(url.password)}`;
  return 'Basic ' + Buffer.from(signIn).toString('base64');
}

/** Cookies live only as long as one fetch, some shops redirect in circles without them. */
class CookieJar {
  #byHost = new Map<string, Map<string, string>>();
  headerFor(host: string) {
    const cookies = [...(this.#byHost.get(host) ?? [])];
    return cookies.map(([name, value]) => `${name}=${value}`).join('; ');
  }
  keep(host: string, setCookies: string[]) {
    for (const line of setCookies) {
      const [, name, value] = /^\s*([^=;\s]+)=([^;]*)/.exec(line) ?? [];
      if (!name) {
        continue;
      }
      const cookies = this.#byHost.get(host) ?? new Map<string, string>();
      this.#byHost.set(host, cookies.set(name, value));
    }
  }
}

async function fetchOnce(
  url: URL,
  signal: AbortSignal,
  max: number,
  headers: Record<string, string>,
): Promise<Answer> {
  const found = await publicAddressesOf(url.hostname);
  signal.throwIfAborted();
  // the socket goes to an address that was just checked, so the name cannot change its answer in between
  const lookup: LookupFunction = (_host, options, callback) =>
    answerLookup(found, options, callback);
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.request(
      url,
      { lookup, headers, signal, agent: false, method: 'GET' },
      response => {
        readAnswer(response, max, () => request.destroy()).then(resolve, reject);
      },
    );
    request.on('error', reject);
    request.end();
  });
}

async function readAnswer(
  response: http.IncomingMessage,
  max: number,
  hangUp: () => void,
): Promise<Answer> {
  const status = response.statusCode ?? 0;
  const answer = {
    status,
    type: response.headers['content-type'] ?? '',
    cookies: response.headers['set-cookie'] ?? [],
  };
  const location = status >= 300 && status < 400 ? response.headers.location : undefined;
  if (location) {
    response.destroy();
    return { ...answer, body: Buffer.alloc(0), location };
  }
  return { ...answer, body: await readBody(response, max, hangUp) };
}

function readBody(response: http.IncomingMessage, max: number, hangUp: () => void) {
  return new Promise<Buffer>((resolve, reject) => {
    const refuse = () => {
      hangUp();
      reject(new Fail(413, 'too_big', 'That page or picture is too big to read.'));
    };
    if (+(response.headers['content-length'] ?? 0) > max) {
      refuse();
      return;
    }
    const unpacked = unpack(response);
    const chunks: Buffer[] = [];
    let bytes = 0;
    unpacked.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > max) {
        unpacked.destroy();
        refuse();
      } else {
        chunks.push(chunk);
      }
    });
    unpacked.on('end', () => resolve(Buffer.concat(chunks)));
    unpacked.on('error', reject);
    response.on('error', reject);
    response.on('aborted', () => reject(new Error('cut off')));
  });
}

function unpack(response: http.IncomingMessage): Readable {
  const encoding = String(response.headers['content-encoding'] ?? '').toLowerCase();
  if (encoding.includes('gzip')) {
    return response.pipe(createGunzip());
  }
  switch (encoding) {
    case 'br':
      return response.pipe(createBrotliDecompress());
    case 'deflate':
      return response.pipe(createInflate());
    case 'zstd':
      return response.pipe(createZstdDecompress());
    default:
      return response;
  }
}
