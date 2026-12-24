// Fetching addresses that came from a person, an email or a web page. Public http(s) only: never this server, the home network or cloud metadata.
import { lookup as resolve } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP } from 'node:net';
import type { Readable } from 'node:stream';
import {
  createBrotliDecompress,
  createGunzip,
  createInflate,
  createZstdDecompress,
} from 'node:zlib';
import { Fail } from '../store.ts';
export interface Fetched {
  status: number;
  type: string;
  body: Buffer;
  url: string;
}

const closed = new BlockList();
const open6 = new BlockList();
for (const [a, n] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const) {
  closed.addSubnet(a, n);
}
// IPv6: only global unicast counts as public, minus the parts of it that are test ranges or carry an IPv4 address inside (Teredo, 6to4).
open6.addSubnet('2000::', 3, 'ipv6');
for (const [a, n] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
] as const) {
  closed.addSubnet(a, n, 'ipv6');
}
/** True for an address on the public internet. IPv4-mapped and NAT64 addresses fall outside 2000::/3, so they are refused. */
export const isPublic = (ip: string) => {
  const v = isIP(ip.split('%')[0]);
  return v === 4
    ? !closed.check(ip)
    : v === 6
      ? !ip.includes('%') && open6.check(ip, 'ipv6') && !closed.check(ip, 'ipv6')
      : false;
};
/** For tests. DRESSER_ALLOW_PRIVATE_FETCH=1 opens the home network too, =only opens nothing but this machine and the home network. */
export const privateOk = () => /^(?:1|only)$/.test(process.env.DRESSER_ALLOW_PRIVATE_FETCH ?? '');

/** Checks the form of an address and returns it without credentials or fragment. */
export function webUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new Fail(400, 'bad_url', 'That is not a web address.');
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    throw new Fail(400, 'bad_url', 'Only http and https addresses can be opened.');
  }
  u.hash = '';
  return u;
}
async function addresses(host: string) {
  const bare = host.replace(/^\[|\]$/g, '');
  if (
    process.env.DRESSER_ALLOW_PRIVATE_FETCH === 'only' &&
    bare !== 'localhost' &&
    (!isIP(bare) || isPublic(bare))
  ) {
    throw new Fail(502, 'unreachable', `${bare} could not be found.`);
  }
  const no = () =>
    new Fail(400, 'private_url', 'That address is on a private network, so it was not opened.');
  if (isIP(bare)) {
    if (!privateOk() && !isPublic(bare)) {
      throw no();
    }
    return [{ address: bare, family: isIP(bare) }];
  }
  if (
    !privateOk() &&
    (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|arpa)$/i.test(
      bare.replace(/\.$/, ''),
    ) ||
      !bare.includes('.'))
  ) {
    throw no();
  }
  let all: { address: string; family: number }[];
  try {
    all = await resolve(bare, { all: true, verbatim: false });
  } catch {
    throw new Fail(502, 'unreachable', `${bare} could not be found.`);
  }
  // one private answer is enough to refuse: a name that mixes both is being used to get inside
  if (!all.length || (!privateOk() && all.some(a => !isPublic(a.address)))) {
    throw no();
  }
  return all;
}
/** For a library that opens its own connection: the name is looked up and checked at the moment of connecting. */
export const publicLookup = (
  host: string,
  o: any,
  cb: (e: any, a?: any, family?: number) => void,
) => {
  addresses(host).then(
    ok => (typeof o === 'object' && o.all ? cb(null, ok) : cb(null, ok[0].address, ok[0].family)),
    cb,
  );
};
const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36 Dresser/1.0';
type Opts = { max?: number; timeout?: number; accept?: string; headers?: Record<string, string> };

export async function safeFetch(url: string, o: Opts = {}): Promise<Fetched> {
  const max = o.max ?? 8 * 1024 * 1024;
  const ms = o.timeout ?? 15000;
  const stop = AbortSignal.timeout(ms);
  const jar = new Map<string, Map<string, string>>();
  let u = webUrl(url);
  const first = u.origin;
  const auth = u.username
    ? 'Basic ' +
      Buffer.from(`${decodeURIComponent(u.username)}:${decodeURIComponent(u.password)}`).toString(
        'base64',
      )
    : undefined;
  try {
    for (let hop = 0; hop < 7; hop++) {
      u.username = u.password = '';
      const r = await once(u, stop, max, {
        'user-agent': UA,
        accept:
          o.accept ??
          'text/html,application/xhtml+xml,application/json;q=0.9,image/webp,image/*;q=0.8,*/*;q=0.7',
        'accept-language': 'en-GB,en;q=0.9',
        'accept-encoding': 'gzip, deflate, br, zstd',
        ...(u.origin === first &&
          o.headers) /* a key is for the server it was sent to, not for where that one points */,
        ...(auth && u.origin === first && { authorization: auth }),
        ...(jar.get(u.host)?.size && {
          cookie: [...jar.get(u.host)!].map(c => c.join('=')).join('; '),
        }),
      });
      // cookies live only as long as this one request, some shops redirect in circles without them
      for (const c of r.cookies) {
        const m = /^\s*([^=;\s]+)=([^;]*)/.exec(c);
        if (m) {
          (jar.get(u.host) ?? jar.set(u.host, new Map()).get(u.host)!).set(m[1], m[2]);
        }
      }
      if (!r.location) {
        return { status: r.status, type: r.type, body: r.body, url: u.href };
      }
      u = webUrl(new URL(r.location, u).href);
    }
  } catch (e: any) {
    if (e instanceof Fail) {
      throw e;
    }
    if (stop.aborted) {
      throw new Fail(504, 'timeout', `${u.host} took too long to answer.`);
    }
    throw new Fail(502, 'unreachable', `${u.host} could not be reached.`);
  }
  throw new Fail(502, 'unreachable', `${u.host} kept sending us somewhere else.`);
}
async function once(u: URL, signal: AbortSignal, max: number, headers: Record<string, string>) {
  const ok = await addresses(u.hostname);
  signal.throwIfAborted();
  return new Promise<{
    status: number;
    type: string;
    body: Buffer;
    location?: string;
    cookies: string[];
  }>((done, bad) => {
    // the socket goes to an address that was just checked, so the name cannot change its answer in between
    const lookup: any = (_h: string, opt: any, cb: Function) =>
      typeof opt === 'object' && opt.all ? cb(null, ok) : cb(null, ok[0].address, ok[0].family);
    const q = (u.protocol === 'https:' ? https : http).request(
      u,
      { lookup, headers, signal, agent: false, method: 'GET' },
      res => {
        const status = res.statusCode ?? 0;
        const location = status >= 300 && status < 400 ? res.headers.location : undefined;
        const base = {
          status,
          type: res.headers['content-type'] ?? '',
          cookies: res.headers['set-cookie'] ?? [],
        };
        if (location) {
          res.destroy();
          return done({ ...base, body: Buffer.alloc(0), location });
        }
        const big = () => {
          q.destroy();
          bad(new Fail(413, 'too_big', 'That page or picture is too big to read.'));
        };
        if (+(res.headers['content-length'] ?? 0) > max) {
          return big();
        }
        const enc = String(res.headers['content-encoding'] ?? '').toLowerCase();
        const z = /gzip/.test(enc)
          ? createGunzip()
          : enc === 'br'
            ? createBrotliDecompress()
            : enc === 'deflate'
              ? createInflate()
              : enc === 'zstd'
                ? createZstdDecompress()
                : null;
        const src: Readable = z ? res.pipe(z) : res;
        const parts: Buffer[] = [];
        let n = 0;
        src.on('data', (b: Buffer) => {
          n += b.length;
          if (n > max) {
            src.destroy();
            big();
          } else {
            parts.push(b);
          }
        });
        src.on('end', () => done({ ...base, body: Buffer.concat(parts) }));
        src.on('error', bad);
        res.on('error', bad);
        res.on('aborted', () => bad(new Error('cut off')));
      },
    );
    q.on('error', bad);
    q.end();
  });
}
