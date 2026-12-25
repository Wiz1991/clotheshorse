// Without a sign-in only the network at home keeps strangers out, so a request that comes from anywhere else is refused.
import { isIP } from 'node:net';
import type { Req } from '../../core/context.ts';
import { isLocalName, isPublic } from '../../core/network-address.ts';

/** Where a proxy or a tunnel says who is really asking. */
const VISITOR_HEADERS = ['x-forwarded-for', 'cf-connecting-ip', 'x-real-ip', 'forwarded'];

/** The addresses in such a header, also when they are written as for="[2001:db8::1]:4711". */
const addressesIn = (header: string) =>
  header
    .split(/[,;]/)
    .map(part => part.trim().replace(/^for=/i, '').replaceAll('"', ''))
    .map(part => /^\[(.+)\]/.exec(part)?.[1] ?? part.replace(/^([\d.]+):\d+$/, '$1'));

function isFromOutside(request: Req): boolean {
  const named = VISITOR_HEADERS.flatMap(name => request.headers[name] ?? []).flatMap(addressesIn);
  // IPv4 may come written as IPv6
  return [request.ip, ...named].some(address => isPublic(address.replace(/^::ffff:/i, '')));
}

const nameOf = (host: string) =>
  host
    .replace(/:\d+$/, '')
    .replace(/^\[|\]$/g, '')
    .toLowerCase();

/** A website can point its own name at a server at home and then talk to it from the browser of whoever visits. So the name has to be one that belongs here. */
function isOwnName(host: string): boolean {
  const name = nameOf(host);
  const url = process.env.DRESSER_URL;
  return (
    isIP(name) > 0 ||
    isLocalName(name) ||
    name.endsWith('.ts.net') ||
    (!!url && URL.canParse(url) && nameOf(new URL(url).host) === name)
  );
}

/** Why this request is refused on a server without a sign-in, or nothing. */
export function refusedWithoutSignIn(request: Req): string | undefined {
  if (isFromOutside(request)) {
    return 'This Komoda has no sign-in, so it only opens on the home network.';
  }
  if (![request.host, request.headers.host ?? ''].every(isOwnName)) {
    return 'This Komoda has no sign-in and does not know this address. Set DRESSER_URL on the server to it.';
  }
}
