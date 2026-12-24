import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isPublic } from '../../../server/core/network-address.ts';
import { safeFetch } from '../../../server/core/safe-fetch.ts';
import { withEnv } from '../../fixtures/environment.ts';

/** A web server on this machine. `requests` holds the headers of what reached it. */
let server: http.Server;
let url = '';
let requests: http.IncomingHttpHeaders[] = [];

type Page = (request: http.IncomingMessage, response: http.ServerResponse) => void;
const PAGES: Record<string, Page> = {
  '/zip': (_, response) => {
    response.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip' });
    response.end(gzipSync('hello'));
  },
  '/bomb': (_, response) => {
    response.writeHead(200, { 'content-encoding': 'gzip' });
    response.end(gzipSync(Buffer.alloc(3e6)));
  },
  '/sets-cookie': (_, response) => {
    response.writeHead(302, { location: '/shows-cookie', 'set-cookie': 'a=1; Path=/' });
    response.end();
  },
  '/shows-cookie': (request, response) => {
    response.writeHead(200, { 'content-type': 'text/plain' });
    response.end(request.headers.cookie ?? 'no cookie');
  },
  '/loop': (_, response) => {
    response.writeHead(302, { location: '/loop' });
    response.end();
  },
  '/to-a-file': (_, response) => {
    response.writeHead(302, { location: 'file:///etc/passwd' });
    response.end();
  },
  '/never-ends': (_, response) => {
    response.writeHead(200);
    response.write('x');
  },
  '/gone': (_, response) => {
    response.writeHead(404, { 'content-type': 'text/plain' });
    response.end('gone');
  },
};
const plainPage: Page = (_, response) => {
  response.writeHead(200, { 'content-type': 'text/plain' });
  response.end('ok');
};

beforeEach(async () => {
  withEnv({ DRESSER_ALLOW_PRIVATE_FETCH: '1' });
  requests = [];
  server = http.createServer((request, response) => {
    requests.push(request.headers);
    const page = PAGES[request.url!] ?? plainPage;
    page(request, response);
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(() => {
  server.closeAllConnections();
  server.close();
});

describe('which addresses are public', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.20.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '100.100.100.200',
    '0.0.0.0',
    '224.0.0.1',
    '255.255.255.255',
    '198.18.0.1',
    '::1',
    '::',
    'fe80::1',
    'fe80::1%en0',
    'fc00::1',
    'fd00:ec2::254',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '64:ff9b::7f00:1',
    '2002:7f00:1::',
    '2001:0:1::',
    '2001:db8::1',
    'ff02::1',
    'nonsense',
  ])('%s is not', ip => {
    expect(isPublic(ip)).toBe(false);
  });

  it.each([
    '1.1.1.1',
    '8.8.8.8',
    '172.32.0.1',
    '100.63.0.1',
    '2606:4700:4700::1111',
    '2a00:1450:4009::200e',
  ])('%s is', ip => {
    expect(isPublic(ip)).toBe(true);
  });
});

describe('an address that must not be opened', () => {
  beforeEach(() => {
    withEnv({ DRESSER_ALLOW_PRIVATE_FETCH: undefined });
  });

  it('is refused when it is this machine, and nothing is sent there', async () => {
    await expect(safeFetch(url)).rejects.toMatchObject({ code: 'private_url' });

    expect(requests).toHaveLength(0);
  });

  it.each([
    'http://localhost/',
    'http://2130706433/',
    'http://0x7f.1/',
    'http://127.1/',
    'http://[::1]/',
    'http://[::ffff:127.0.0.1]/',
    'http://169.254.169.254/latest/meta-data/',
    'http://printer.local/',
    'http://router/',
    'http://metadata.google.internal/',
  ])('is refused when it is inside the network, however it is written: %s', async address => {
    await expect(safeFetch(address)).rejects.toMatchObject({ code: 'private_url' });

    expect(requests).toHaveLength(0);
  });

  it.each(['file:///etc/passwd', 'ftp://example.com/', 'javascript:alert(1)', 'nope'])(
    'is refused when it is not one of the web: %s',
    async address => {
      await expect(safeFetch(address)).rejects.toMatchObject({ code: 'bad_url' });

      expect(requests).toHaveLength(0);
    },
  );
});

describe('a page that points somewhere else', () => {
  it('is followed with the cookies it set', async () => {
    const page = await safeFetch(url + '/sets-cookie');

    expect(page.body.toString()).toBe('a=1');
    expect(page.url).toBe(url + '/shows-cookie');
  });

  it('is given up when it goes in circles', async () => {
    await expect(safeFetch(url + '/loop')).rejects.toMatchObject({ code: 'unreachable' });
  });

  it('is checked again: it cannot lead to a file', async () => {
    await expect(safeFetch(url + '/to-a-file')).rejects.toMatchObject({ code: 'bad_url' });
  });
});

describe('reading a page', () => {
  it('unpacks a compressed one', async () => {
    const page = await safeFetch(url + '/zip');

    expect(page.body.toString()).toBe('hello');
  });

  it('stops when it unpacks to more than is allowed', async () => {
    const page = safeFetch(url + '/bomb', { max: 1e6 });

    await expect(page).rejects.toMatchObject({ code: 'too_big' });
  });

  it('stops when it takes too long', async () => {
    const page = safeFetch(url + '/never-ends', { timeout: 200 });

    await expect(page).rejects.toMatchObject({ code: 'timeout' });
  });

  it('gives the status of the server as it is', async () => {
    const page = await safeFetch(url + '/gone');

    expect(page.status).toBe(404);
  });

  it('sends a sign-in in the address as a header', async () => {
    await safeFetch(url.replace('http://', 'http://me:pw@'));

    const expected = 'Basic ' + Buffer.from('me:pw').toString('base64');
    expect(requests[0].authorization).toBe(expected);
  });
});
