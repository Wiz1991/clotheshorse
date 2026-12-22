// What does not depend on any screen: the container itself, its data, and the rules of its API. Runs once, not per screen size.
import { randomBytes } from 'node:crypto';
import { HOUR, dryHours, where } from '../../shared/logic.ts';
import { form, garment } from './pictures.ts';
import { docker } from './dresser.ts';
import { expect, outs, Dresser, test } from './test.ts';

const get = (dresser: Dresser, path: string, headers: Record<string, string> = {}) => fetch(dresser.url + path, { headers });
/** The forecast for a trip arrives in the background, so it is left out. */
const facts = (s: any, k: string) => k === 'trips' ? s.trips.map(({ temp: _t, rain: _r, how: _h, ...t }: any) => t) : s[k], same = (a: any, b: any, keys = ['items', 'plans', 'trips', 'day', 'again', 'wearing', 'log', 'settings']) => { for (const k of keys) expect(facts(b, k), k).toEqual(facts(a, k)); };
/** A wardrobe with something in every corner: a photo, a day with two outfits, a wash, a key, a paired tablet. */
async function live(dresser: Dresser) {
  const m = (await dresser.call('POST', '/api/media', await form(garment(), { kind: 'front' }))).data; await dresser.call('PATCH', '/api/items/s1', { name: 'Kept', photos: { front: m.id } }); await dresser.call('PATCH', '/api/settings', { ntfy: 'https://ntfy.sh/kept-secret' });
  await dresser.call('POST', '/api/wear', { ids: ['s3', 's14', 's18'], occ: 'casual' }); await dresser.call('POST', '/api/wear', { ids: ['s2', 's14'], occ: 'smartcasual' }); await dresser.call('POST', '/api/piece', { id: 's3', to: 'basket' }); await dresser.call('POST', '/api/laundry/start', { load: 'dark', minutesAgo: 10 });
  const { code } = await dresser.call('POST', '/api/tablets/code'), t = await fetch(dresser.url + '/api/tablets/pair', { method: 'POST', headers: { 'x-dresser': '1', 'content-type': 'application/json' }, body: JSON.stringify({ code, name: 'Hall' }) }); expect(t.status).toBe(200); return { photo: m.id as string, tablet: t.headers.getSetCookie()[0].split(';')[0] };
}

test('tells Docker it is healthy, runs without rights, and writes only to its own folder', async ({ dresser }) => {
  await expect.poll(() => docker('inspect', '-f', '{{.State.Health.Status}}', dresser.name), { timeout: 15_000 }).toBe('healthy'); expect(await (await get(dresser, '/healthz')).json()).toEqual({ ok: true });
  expect(await docker('exec', dresser.name, 'id', '-u')).toBe('1000'); await expect(docker('exec', dresser.name, 'touch', '/app/x')).rejects.toThrow(/read-only/i); expect(await docker('exec', dresser.name, 'sh', '-c', 'grep CapEff /proc/1/status')).toMatch(/0{16}$/);
  const history = await docker('history', '--no-trunc', '--format', '{{.CreatedBy}}', process.env.DRESSER_IMAGE ?? 'dresser:dev'); expect(history).not.toMatch(/sk-ant|password|secret|api[_-]?key/i);
});

test('the sign-in link names the port outside the container, and signs in once', async ({ dresser }) => {
  const at = new URL(dresser.url), out = await docker('exec', '-e', `DRESSER_PORT=${at.port}`, dresser.name, 'node', 'server/sign-in.ts'), link = /https?:\S+/.exec(out)![0]; expect(new URL(link).port).toBe(at.port);
  const go = () => fetch(link.replace('localhost', at.hostname), { redirect: 'manual' }), first = await go(), cookie = first.headers.getSetCookie().map(c => c.split(';')[0]).join('; '); expect(cookie).toContain('session_token'); expect((await get(dresser, '/api/state', { cookie })).status).toBe(200);
  expect((await go()).headers.getSetCookie().join(), 'a second time').not.toContain('session_token=');
});

test('stops quickly and cleanly while a browser is connected', async ({ dresser }) => {
  const c = new AbortController(), r = await fetch(dresser.url + '/api/events', { headers: { cookie: dresser.cookie }, signal: c.signal }); expect(r.headers.get('content-type')).toContain('text/event-stream'); const t = Date.now(); await dresser.stop(); expect(Date.now() - t, 'milliseconds to stop').toBeLessThan(6000);
  expect(await docker('inspect', '-f', '{{.State.ExitCode}} {{.State.OOMKilled}}', dresser.name)).toBe('0 false'); c.abort();
});

test('a restart and an update keep everything', async ({ dresser }) => {
  test.slow(); const { photo, tablet } = await live(dresser), was = await dresser.state(), keys = await dresser.call('GET', '/api/secrets'); expect(outs(was)).toHaveLength(2);
  await dresser.restart(); same(was, await dresser.state()); await dresser.replace(); same(was, await dresser.state()); expect(await dresser.call('GET', '/api/secrets')).toEqual(keys);
  expect((await get(dresser, '/api/state', { cookie: tablet })).status, 'the tablet is still paired').toBe(200); const pic = await get(dresser, `/media/${photo}?w=320`, { cookie: dresser.cookie }); expect(pic.status).toBe(200); expect((await pic.arrayBuffer()).byteLength).toBeGreaterThan(1000);
});

test('a container that is killed in the middle loses nothing that was confirmed', async ({ dresser }) => {
  test.slow(); for (let n = 0; n < 5; n++) await dresser.call('PATCH', '/api/items/s1', { name: 'Change ' + n }); await docker('kill', dresser.name); await docker('start', dresser.name); await dresser.ready(); expect((await dresser.state()).items.find(i => i.id === 's1')!.name).toBe('Change 4');
});


test('a backup restores on a new server, and a damaged one changes nothing', async ({ dresser }) => {
  test.slow(); const { photo } = await live(dresser), was = await dresser.state(), r = await get(dresser, '/api/export', { cookie: dresser.cookie }); expect(r.status).toBe(200); expect(r.headers.get('content-disposition')).toMatch(/dresser-\d{4}-\d\d-\d\d\.zip/); const zip = Buffer.from(await r.arrayBuffer()); expect(zip.includes(Buffer.from('kept-secret'))).toBe(false);
  const send = (to: Dresser, b: Buffer) => { const f = new FormData(); f.set('file', new Blob([new Uint8Array(b)], { type: 'application/zip' }), 'dresser.zip'); return to.call('POST', '/api/restore', f); }, fresh = await new Dresser().start();
  try { await fresh.setUp(); await send(fresh, zip); const s = await fresh.state(); same(was, s, ['items', 'plans', 'trips', 'day', 'again', 'log']); expect((await get(fresh, '/media/' + photo, { cookie: fresh.cookie })).status).toBe(200);
    const hurt = Buffer.from(zip); hurt.fill(0, zip.length >> 1, (zip.length >> 1) + 400); for (const b of [hurt, zip.subarray(0, zip.length - 300), randomBytes(5000)]) await expect(send(fresh, b)).rejects.toMatchObject({ status: expect.any(Number) }); same(s, await fresh.state());
  } finally { await fresh.remove(); }
});

test('copies itself every day into the data folder', async ({ dresser }) => { await expect.poll(() => docker('exec', dresser.name, 'ls', '/data/backups').catch(() => ''), { timeout: 40_000 }).toMatch(/dresser-\d{4}-\d\d-\d\d\.db/); });

test('only OWNER_EMAIL and the list decide who comes in, also for those who are in already', async ({ dresser }) => {
  const all = (await dresser.state()).items.length; expect(all).toBeGreaterThan(20); await expect(dresser.enter('ben@example.com')).rejects.toThrow(/not on the list/); dresser.o.env = { ALLOWED_EMAILS: 'ben@example.com, zoe@example.com' }; await dresser.replace(); const ben = await dresser.enter('ben@example.com'); expect((await dresser.call('GET', '/api/state', undefined, ben)).items).toEqual([]);
  dresser.o.env = {}; await dresser.replace(); await expect(dresser.call('GET', '/api/state', undefined, ben)).rejects.toMatchObject({ status: 401 }); await expect(dresser.enter('ben@example.com')).rejects.toThrow(/not on the list/);
  // another address in the settings takes the wardrobe over, and the one before is out
  dresser.o.env = { OWNER_EMAIL: 'new@example.com' }; await dresser.replace(); await expect(dresser.state()).rejects.toMatchObject({ status: 401 }); expect((await dresser.call('GET', '/api/state', undefined, await dresser.enter('new@example.com'))).items).toHaveLength(all);
});

test('nobody gets in without signing in, a foreign page cannot write, and a tablet can only do its part', async ({ dresser }) => {
  const { photo, tablet } = await live(dresser), item = JSON.stringify({ name: 'x' }), json = { 'content-type': 'application/json' };
  for (const p of ['/api/state', '/api/events', '/api/export', '/api/secrets', '/api/system', '/%61pi/state', '/media/' + photo]) expect((await get(dresser, p)).status, p).toBe(401);
  expect((await fetch(dresser.url + '/api/items/s1', { method: 'PATCH', headers: { cookie: dresser.cookie, ...json }, body: item })).status, 'without our header').toBe(403);
  expect((await fetch(dresser.url + '/api/items/s1', { method: 'PATCH', headers: { cookie: tablet, 'x-dresser': '1', ...json }, body: item })).status, 'a tablet changing an item').toBe(403); for (const p of ['/api/secrets', '/api/export', '/api/system']) expect((await get(dresser, p, { cookie: tablet })).status, 'tablet ' + p).toBe(403);
  const s = await (await get(dresser, '/api/state', { cookie: tablet })).text(); expect(s).not.toMatch(/kept-secret/); await dresser.call('POST', '/api/piece', { id: 's14', to: 'worn' }, tablet);
  for (const p of ['/..%2f..%2fdata/dresser.db', '/assets/..%2f..%2fpackage.json', '/media/..%2fdresser.db', '/.env', '/package.json']) { const r = await get(dresser, p, { cookie: dresser.cookie }), t = await r.text(); expect(/better-sqlite3|SQLite format/.test(t), p).toBe(false); }
  const h = (await get(dresser, '/')).headers; expect(h.get('content-security-policy')).toContain("default-src 'self'"); expect(h.get('x-content-type-options')).toBe('nosniff'); expect(h.get('access-control-allow-origin')).toBeNull();
});

test('guessing pairing codes is slowed down', async ({ dresser }) => { const code = []; for (let n = 0; n < 12; n++) code.push(await dresser.call('POST', '/api/tablets/pair', { code: '00000' + n % 10 }, 'x=1').then(() => 200, e => e.status)); expect(code[0]).toBe(403); expect(code.at(-1)).toBe(429); expect((await dresser.state()).items.length, 'the owner is not locked out').toBeGreaterThan(0); });

test('every change is announced to the other devices, and Undo takes it back', async ({ dresser }) => {
  const c = new AbortController(), r = await fetch(dresser.url + '/api/events', { headers: { cookie: dresser.cookie }, signal: c.signal }), seen: string[] = []; (async () => { const d = new TextDecoder(); for await (const x of r.body as any) seen.push(d.decode(x)); })().catch(() => {});
  const was = await dresser.state(), a = await dresser.call('PATCH', '/api/items/s1', { name: 'New name' }); await expect.poll(() => seen.join('')).toContain('data: ' + a.rev); await dresser.call('POST', '/api/undo/' + a.undo); expect((await dresser.state()).items).toEqual(was.items); c.abort();
});

test('a whole day: two outfits, one tap per piece, and a wash that finishes by the clock', async ({ dresser }) => {
  const of = async (id: string) => (await dresser.state()).items.find(i => i.id === id)!, was = await of('s2'); await dresser.call('POST', '/api/wear', { ids: ['s2', 's14', 's18'], occ: 'smartcasual' }); await dresser.call('POST', '/api/wear', { ids: ['s6', 's14'], occ: 'smartcasual' }); expect(outs(await dresser.state()).map(o => o.occ)).toEqual(['smartcasual', 'smartcasual']);
  await dresser.call('POST', '/api/piece', { id: 's2', to: 'washing' }); expect(await of('s2')).toMatchObject({ status: 'washing', total: was.total + 1 }); await dresser.call('POST', '/api/piece', { id: 's14', to: 'again' }); expect((await dresser.state()).again).toEqual(['s14']); await dresser.call('POST', '/api/return', {}); expect((await dresser.state()).wearing).toBeNull();
  await dresser.call('POST', '/api/laundry/basket', { ids: ['s2'], on: true }); await dresser.call('POST', '/api/laundry/start', { ids: ['s2'], minutesAgo: Math.min(1440, (dryHours(await of('s2')) + 3) * HOUR / 6e4) }); const s = await dresser.state(); expect(where(await of('s2'), s.now, s.settings).k).toBe('ready'); await dresser.call('POST', '/api/wear', { ids: ['s2'], occ: 'smartcasual' }); await dresser.call('POST', '/api/return', {}); expect(await of('s2'), 'starts at nought after the wash').toMatchObject({ wears: 1 });
});

test('keys are encrypted on disk and nothing private is in the log', async ({ dresser }) => {
  await dresser.call('PUT', '/api/mail', { host: 'imap.example.com', port: 993, user: 'sam@example.com', pass: 'sk-ant-very-secret' }).catch(() => null); expect(await dresser.logs()).not.toMatch(/sk-ant-very-secret|session_token|magic-link\/verify\?token/); expect(JSON.stringify(await dresser.call('GET', '/api/secrets'))).not.toContain('very-secret');
  await expect(docker('exec', dresser.name, 'grep', '-rl', 'sk-ant-very-secret', '/data')).rejects.toThrow();
});

test.describe('a server with little memory', () => {
  test.use({ begin: 'empty', args: ['--memory', '450m', '--memory-swap', '450m'] });
  test('still adds a photo: the simple background removal takes over and the original stays', async ({ dresser }) => {
    test.slow(); const m = await dresser.call('POST', '/api/media', await form(garment(), { kind: 'front' })), { data: d } = await dresser.change('POST', '/api/drafts', { photos: { front: m.data.id } }), x = await dresser.until(s => s.drafts.find(x => x.id === d.id && x.state !== 'working'), 80_000); expect(x.state).toBe('ready');
    const { data: i } = await dresser.change('POST', `/api/drafts/${d.id}/accept`, { item: { type: 'tee', name: 'Kept' } }); expect(i.photos.front).toBe(m.data.id); expect((await fetch(`${dresser.url}/media/${m.data.id}`, { headers: { cookie: dresser.cookie } })).status).toBe(200);
  });
});
