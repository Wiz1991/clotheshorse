// Which addresses are on the public internet. Everything else is this server, the home network or cloud metadata.
import { lookup as resolve } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { Fail } from './store.ts';

/** Refused, whatever else is said about them. */
const reserved = new BlockList();
for (const [network, prefix] of [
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
  reserved.addSubnet(network, prefix);
}
// IPv6: only global unicast counts as public, minus the parts of it that are test ranges or carry an IPv4 address inside (Teredo, 6to4).
const globalUnicast = new BlockList();
globalUnicast.addSubnet('2000::', 3, 'ipv6');
for (const [network, prefix] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
] as const) {
  reserved.addSubnet(network, prefix, 'ipv6');
}

/** True for an address on the public internet. IPv4-mapped and NAT64 addresses fall outside 2000::/3, so they are refused. */
export function isPublic(ip: string) {
  const hasZone = ip.includes('%');
  switch (isIP(ip.split('%')[0])) {
    case 4:
      return !reserved.check(ip);
    case 6:
      return !hasZone && globalUnicast.check(ip, 'ipv6') && !reserved.check(ip, 'ipv6');
    default:
      return false;
  }
}

/** For tests. DRESSER_ALLOW_PRIVATE_FETCH=1 opens the home network too, =only opens nothing but this machine and the home network. */
export const privateOk = () => /^(?:1|only)$/.test(process.env.DRESSER_ALLOW_PRIVATE_FETCH ?? '');
const isPrivateOnly = () => process.env.DRESSER_ALLOW_PRIVATE_FETCH === 'only';

const LOCAL_NAME = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|arpa)$/i;
/** A name that only means something on this network. */
export const isLocalName = (name: string) =>
  LOCAL_NAME.test(name.replace(/\.$/, '')) || !name.includes('.');

const notFound = (host: string) => new Fail(502, 'unreachable', `${host} could not be found.`);
const isPrivate = () =>
  new Fail(400, 'private_url', 'That address is on a private network, so it was not opened.');

export interface Address {
  address: string;
  family: number;
}
/** The addresses of a host, looked up now. Throws when it is not a public one. */
export async function publicAddressesOf(hostname: string): Promise<Address[]> {
  const host = hostname.replace(/^\[|\]$/g, '');
  const family = isIP(host);
  if (isPrivateOnly() && host !== 'localhost' && (!family || isPublic(host))) {
    throw notFound(host);
  }
  if (family) {
    if (!privateOk() && !isPublic(host)) {
      throw isPrivate();
    }
    return [{ address: host, family }];
  }
  if (!privateOk() && isLocalName(host)) {
    throw isPrivate();
  }

  let found: Address[];
  try {
    found = await resolve(host, { all: true, verbatim: false });
  } catch {
    throw notFound(host);
  }
  // one private answer is enough to refuse: a name that mixes both is being used to get inside
  if (!found.length || (!privateOk() && found.some(one => !isPublic(one.address)))) {
    throw isPrivate();
  }
  return found;
}

type LookupCallback = (error: any, address?: any, family?: number) => void;
/** Answers a lookup the way node:dns does: all addresses when that is asked for, else the first. */
export function answerLookup(found: Address[], options: any, callback: LookupCallback) {
  if (typeof options === 'object' && options.all) {
    callback(null, found);
  } else {
    callback(null, found[0].address, found[0].family);
  }
}
/** For a library that opens its own connection: the name is looked up and checked at the moment of connecting. */
export const publicLookup = (host: string, options: any, callback: LookupCallback) => {
  publicAddressesOf(host).then(found => answerLookup(found, options, callback), callback);
};
