import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { isPublic, safeFetch } from '../../../server/core/safe-fetch.ts';

let s: http.Server;
let url = '';
let seen: http.IncomingHttpHeaders[] = [];
beforeEach(async () => {
  process.env.DRESSER_ALLOW_PRIVATE_FETCH = '1';
  seen = [];
  s = http.createServer((q, a) => {
    seen.push(q.headers);
    const p = q.url!;
    if (p === '/zip') {
      a.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip' });
      return a.end(gzipSync('hello'));
    }
    if (p === '/bomb') {
      a.writeHead(200, { 'content-encoding': 'gzip' });
      return a.end(gzipSync(Buffer.alloc(3e6)));
    }
    if (p === '/go') {
      a.writeHead(302, { location: '/cookie', 'set-cookie': 'a=1; Path=/' });
      return a.end();
    }
    if (p === '/loop') {
      a.writeHead(302, { location: '/loop' });
      return a.end();
    }
    if (p === '/file') {
      a.writeHead(302, { location: 'file:///etc/passwd' });
      return a.end();
    }
    if (p === '/slow') {
      return void a.writeHead(200).write('x');
    }
    a.writeHead(p === '/gone' ? 404 : 200, { 'content-type': 'text/plain' });
    a.end(q.headers.cookie ?? 'ok');
  });
  await new Promise<void>(ok => s.listen(0, '127.0.0.1', ok));
  url = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
});
afterEach(() => {
  delete process.env.DRESSER_ALLOW_PRIVATE_FETCH;
  s.closeAllConnections();
  s.close();
});

test('only public addresses count as public', () => {
  for (const ip of [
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
  ]) {
    expect(isPublic(ip), ip).toBe(false);
  }
  for (const ip of [
    '1.1.1.1',
    '8.8.8.8',
    '172.32.0.1',
    '100.63.0.1',
    '2606:4700:4700::1111',
    '2a00:1450:4009::200e',
  ]) {
    expect(isPublic(ip), ip).toBe(true);
  }
});
test('addresses inside the network are refused however they are written', async () => {
  delete process.env.DRESSER_ALLOW_PRIVATE_FETCH;
  for (const u of [
    url,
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
  ]) {
    await expect(safeFetch(u), u).rejects.toMatchObject({ code: 'private_url' });
  }
  for (const u of ['file:///etc/passwd', 'ftp://example.com/', 'javascript:alert(1)', 'nope']) {
    await expect(safeFetch(u), u).rejects.toMatchObject({ code: 'bad_url' });
  }
  expect(seen).toHaveLength(0);
});
test('redirects are followed with their cookies and checked each time', async () => {
  const f = await safeFetch(url + '/go');
  expect(f.body.toString()).toBe('a=1');
  expect(f.url).toBe(url + '/cookie');
  await expect(safeFetch(url + '/loop')).rejects.toMatchObject({ code: 'unreachable' });
  await expect(safeFetch(url + '/file')).rejects.toMatchObject({ code: 'bad_url' });
});
test('compressed pages are read, oversized and slow ones are not', async () => {
  expect((await safeFetch(url + '/zip')).body.toString()).toBe('hello');
  await expect(safeFetch(url + '/bomb', { max: 1e6 })).rejects.toMatchObject({ code: 'too_big' });
  await expect(safeFetch(url + '/slow', { timeout: 200 })).rejects.toMatchObject({
    code: 'timeout',
  });
  expect((await safeFetch(url + '/gone')).status).toBe(404);
});
test('a sign-in in the address is sent to that site only as a header', async () => {
  await safeFetch(url.replace('http://', 'http://me:pw@'));
  expect(seen[0].authorization).toBe('Basic ' + Buffer.from('me:pw').toString('base64'));
});
