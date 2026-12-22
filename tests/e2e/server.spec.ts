// What does not depend on any screen: the container itself, its data, and the rules of its API. Runs once, not per screen size.
import { randomBytes } from 'node:crypto';
import { HOUR, dryHours, where } from '../../shared/logic.ts';
import { form, garment } from './pictures.ts';
import { docker } from './horse.ts';
import { expect, outs, Clotheshorse, test } from './test.ts';

const get = (horse: Clotheshorse, path: string, headers: Record<string, string> = {}) => fetch(horse.url + path, { headers });
/** The forecast for a trip arrives in the background, so it is left out. */
const facts = (s: any, k: string) => k === 'trips' ? s.trips.map(({ temp: _t, rain: _r, how: _h, ...t }: any) => t) : s[k], same = (a: any, b: any, keys = ['items', 'plans', 'trips', 'day', 'again', 'wearing', 'log', 'settings']) => { for (const k of keys) expect(facts(b, k), k).toEqual(facts(a, k)); };
/** A wardrobe with something in every corner: a photo, a day with two outfits, a wash, a key, a paired tablet. */
async function live(horse: Clotheshorse) {
  const m = (await horse.call('POST', '/api/media', await form(garment(), { kind: 'front' }))).data; await horse.call('PATCH', '/api/items/s1', { name: 'Kept', photos: { front: m.id } }); await horse.call('PATCH', '/api/settings', { ntfy: 'https://ntfy.sh/kept-secret' });
  await horse.call('POST', '/api/wear', { ids: ['s3', 's14', 's18'], occ: 'casual' }); await horse.call('POST', '/api/wear', { ids: ['s2', 's14'], occ: 'smartcasual' }); await horse.call('POST', '/api/piece', { id: 's3', to: 'basket' }); await horse.call('POST', '/api/laundry/start', { load: 'dark', minutesAgo: 10 });
  const { code } = await horse.call('POST', '/api/tablets/code'), t = await fetch(horse.url + '/api/tablets/pair', { method: 'POST', headers: { 'x-clotheshorse': '1', 'content-type': 'application/json' }, body: JSON.stringify({ code, name: 'Hall' }) }); expect(t.status).toBe(200); return { photo: m.id as string, tablet: t.headers.getSetCookie()[0].split(';')[0] };
}

test('tells Docker it is healthy, runs without rights, and writes only to its own folder', async ({ horse }) => {
  await expect.poll(() => docker('inspect', '-f', '{{.State.Health.Status}}', horse.name), { timeout: 15_000 }).toBe('healthy'); expect(await (await get(horse, '/healthz')).json()).toEqual({ ok: true });
  expect(await docker('exec', horse.name, 'id', '-u')).toBe('1000'); await expect(docker('exec', horse.name, 'touch', '/app/x')).rejects.toThrow(/read-only/i); expect(await docker('exec', horse.name, 'sh', '-c', 'grep CapEff /proc/1/status')).toMatch(/0{16}$/);
  const history = await docker('history', '--no-trunc', '--format', '{{.CreatedBy}}', process.env.CLOTHESHORSE_IMAGE ?? 'clotheshorse:dev'); expect(history).not.toMatch(/sk-ant|password|secret|api[_-]?key/i);
});

test('stops quickly and cleanly while a browser is connected', async ({ horse }) => {
  const c = new AbortController(), r = await fetch(horse.url + '/api/events', { headers: { cookie: horse.cookie }, signal: c.signal }); expect(r.headers.get('content-type')).toContain('text/event-stream'); const t = Date.now(); await horse.stop(); expect(Date.now() - t, 'milliseconds to stop').toBeLessThan(6000);
  expect(await docker('inspect', '-f', '{{.State.ExitCode}} {{.State.OOMKilled}}', horse.name)).toBe('0 false'); c.abort();
});

test('a restart and an update keep everything', async ({ horse }) => {
  test.slow(); const { photo, tablet } = await live(horse), was = await horse.state(), keys = await horse.call('GET', '/api/secrets'); expect(outs(was)).toHaveLength(2);
  await horse.restart(); same(was, await horse.state()); await horse.replace(); same(was, await horse.state()); expect(await horse.call('GET', '/api/secrets')).toEqual(keys);
  expect((await get(horse, '/api/state', { cookie: tablet })).status, 'the tablet is still paired').toBe(200); const pic = await get(horse, `/media/${photo}?w=320`, { cookie: horse.cookie }); expect(pic.status).toBe(200); expect((await pic.arrayBuffer()).byteLength).toBeGreaterThan(1000);
});

test('a container that is killed in the middle loses nothing that was confirmed', async ({ horse }) => {
  test.slow(); for (let n = 0; n < 5; n++) await horse.call('PATCH', '/api/items/s1', { name: 'Change ' + n }); await docker('kill', horse.name); await docker('start', horse.name); await horse.ready(); expect((await horse.state()).items.find(i => i.id === 's1')!.name).toBe('Change 4');
});


test('a backup restores on a new server, and a damaged one changes nothing', async ({ horse }) => {
  test.slow(); const { photo } = await live(horse), was = await horse.state(), r = await get(horse, '/api/export', { cookie: horse.cookie }); expect(r.status).toBe(200); expect(r.headers.get('content-disposition')).toMatch(/clotheshorse-\d{4}-\d\d-\d\d\.zip/); const zip = Buffer.from(await r.arrayBuffer()); expect(zip.includes(Buffer.from('kept-secret'))).toBe(false);
  const send = (to: Clotheshorse, b: Buffer) => { const f = new FormData(); f.set('file', new Blob([new Uint8Array(b)], { type: 'application/zip' }), 'clotheshorse.zip'); return to.call('POST', '/api/restore', f); }, fresh = await new Clotheshorse().start();
  try { await fresh.setUp(); await send(fresh, zip); const s = await fresh.state(); same(was, s, ['items', 'plans', 'trips', 'day', 'again', 'log']); expect((await get(fresh, '/media/' + photo, { cookie: fresh.cookie })).status).toBe(200);
    const hurt = Buffer.from(zip); hurt.fill(0, zip.length >> 1, (zip.length >> 1) + 400); for (const b of [hurt, zip.subarray(0, zip.length - 300), randomBytes(5000)]) await expect(send(fresh, b)).rejects.toMatchObject({ status: expect.any(Number) }); same(s, await fresh.state());
  } finally { await fresh.remove(); }
});

test('copies itself every day into the data folder', async ({ horse }) => { await expect.poll(() => docker('exec', horse.name, 'ls', '/data/backups').catch(() => ''), { timeout: 40_000 }).toMatch(/clotheshorse-\d{4}-\d\d-\d\d\.db/); });

test('only OWNER_EMAIL and the list decide who comes in, also for those who are in already', async ({ horse }) => {
  const all = (await horse.state()).items.length; expect(all).toBeGreaterThan(20); await expect(horse.enter('ben@example.com')).rejects.toThrow(/not on the list/); horse.o.env = { ALLOWED_EMAILS: 'ben@example.com, zoe@example.com' }; await horse.replace(); const ben = await horse.enter('ben@example.com'); expect((await horse.call('GET', '/api/state', undefined, ben)).items).toEqual([]);
  horse.o.env = {}; await horse.replace(); await expect(horse.call('GET', '/api/state', undefined, ben)).rejects.toMatchObject({ status: 401 }); await expect(horse.enter('ben@example.com')).rejects.toThrow(/not on the list/);
  // another address in the settings takes the wardrobe over, and the one before is out
  horse.o.env = { OWNER_EMAIL: 'new@example.com' }; await horse.replace(); await expect(horse.state()).rejects.toMatchObject({ status: 401 }); expect((await horse.call('GET', '/api/state', undefined, await horse.enter('new@example.com'))).items).toHaveLength(all);
});

test('nobody gets in without signing in, a foreign page cannot write, and a tablet can only do its part', async ({ horse }) => {
  const { photo, tablet } = await live(horse), item = JSON.stringify({ name: 'x' }), json = { 'content-type': 'application/json' };
  for (const p of ['/api/state', '/api/events', '/api/export', '/api/secrets', '/api/system', '/%61pi/state', '/media/' + photo]) expect((await get(horse, p)).status, p).toBe(401);
  expect((await fetch(horse.url + '/api/items/s1', { method: 'PATCH', headers: { cookie: horse.cookie, ...json }, body: item })).status, 'without our header').toBe(403);
  expect((await fetch(horse.url + '/api/items/s1', { method: 'PATCH', headers: { cookie: tablet, 'x-clotheshorse': '1', ...json }, body: item })).status, 'a tablet changing an item').toBe(403); for (const p of ['/api/secrets', '/api/export', '/api/system']) expect((await get(horse, p, { cookie: tablet })).status, 'tablet ' + p).toBe(403);
  const s = await (await get(horse, '/api/state', { cookie: tablet })).text(); expect(s).not.toMatch(/kept-secret/); await horse.call('POST', '/api/piece', { id: 's14', to: 'worn' }, tablet);
  for (const p of ['/..%2f..%2fdata/clotheshorse.db', '/assets/..%2f..%2fpackage.json', '/media/..%2fclotheshorse.db', '/.env', '/package.json']) { const r = await get(horse, p, { cookie: horse.cookie }), t = await r.text(); expect(/better-sqlite3|SQLite format/.test(t), p).toBe(false); }
  const h = (await get(horse, '/')).headers; expect(h.get('content-security-policy')).toContain("default-src 'self'"); expect(h.get('x-content-type-options')).toBe('nosniff'); expect(h.get('access-control-allow-origin')).toBeNull();
});

test('guessing pairing codes is slowed down', async ({ horse }) => { const code = []; for (let n = 0; n < 12; n++) code.push(await horse.call('POST', '/api/tablets/pair', { code: '00000' + n % 10 }, 'x=1').then(() => 200, e => e.status)); expect(code[0]).toBe(403); expect(code.at(-1)).toBe(429); expect((await horse.state()).items.length, 'the owner is not locked out').toBeGreaterThan(0); });

test('every change is announced to the other devices, and Undo takes it back', async ({ horse }) => {
  const c = new AbortController(), r = await fetch(horse.url + '/api/events', { headers: { cookie: horse.cookie }, signal: c.signal }), seen: string[] = []; (async () => { const d = new TextDecoder(); for await (const x of r.body as any) seen.push(d.decode(x)); })().catch(() => {});
  const was = await horse.state(), a = await horse.call('PATCH', '/api/items/s1', { name: 'New name' }); await expect.poll(() => seen.join('')).toContain('data: ' + a.rev); await horse.call('POST', '/api/undo/' + a.undo); expect((await horse.state()).items).toEqual(was.items); c.abort();
});

test('a whole day: two outfits, one tap per piece, and a wash that finishes by the clock', async ({ horse }) => {
  const of = async (id: string) => (await horse.state()).items.find(i => i.id === id)!, was = await of('s2'); await horse.call('POST', '/api/wear', { ids: ['s2', 's14', 's18'], occ: 'smartcasual' }); await horse.call('POST', '/api/wear', { ids: ['s6', 's14'], occ: 'smartcasual' }); expect(outs(await horse.state()).map(o => o.occ)).toEqual(['smartcasual', 'smartcasual']);
  await horse.call('POST', '/api/piece', { id: 's2', to: 'washing' }); expect(await of('s2')).toMatchObject({ status: 'washing', total: was.total + 1 }); await horse.call('POST', '/api/piece', { id: 's14', to: 'again' }); expect((await horse.state()).again).toEqual(['s14']); await horse.call('POST', '/api/return', {}); expect((await horse.state()).wearing).toBeNull();
  await horse.call('POST', '/api/laundry/basket', { ids: ['s2'], on: true }); await horse.call('POST', '/api/laundry/start', { ids: ['s2'], minutesAgo: Math.min(1440, (dryHours(await of('s2')) + 3) * HOUR / 6e4) }); const s = await horse.state(); expect(where(await of('s2'), s.now, s.settings).k).toBe('ready'); await horse.call('POST', '/api/wear', { ids: ['s2'], occ: 'smartcasual' }); await horse.call('POST', '/api/return', {}); expect(await of('s2'), 'starts at nought after the wash').toMatchObject({ wears: 1 });
});

test('keys are encrypted on disk and nothing private is in the log', async ({ horse }) => {
  await horse.call('PUT', '/api/mail', { host: 'imap.example.com', port: 993, user: 'sam@example.com', pass: 'sk-ant-very-secret' }).catch(() => null); expect(await horse.logs()).not.toMatch(/sk-ant-very-secret|session_token|magic-link\/verify\?token/); expect(JSON.stringify(await horse.call('GET', '/api/secrets'))).not.toContain('very-secret');
  await expect(docker('exec', horse.name, 'grep', '-rl', 'sk-ant-very-secret', '/data')).rejects.toThrow();
});

test.describe('a server with little memory', () => {
  test.use({ begin: 'empty', args: ['--memory', '450m', '--memory-swap', '450m'] });
  test('still adds a photo: the simple background removal takes over and the original stays', async ({ horse }) => {
    test.slow(); const m = await horse.call('POST', '/api/media', await form(garment(), { kind: 'front' })), { data: d } = await horse.change('POST', '/api/drafts', { photos: { front: m.data.id } }), x = await horse.until(s => s.drafts.find(x => x.id === d.id && x.state !== 'working'), 80_000); expect(x.state).toBe('ready');
    const { data: i } = await horse.change('POST', `/api/drafts/${d.id}/accept`, { item: { type: 'tee', name: 'Kept' } }); expect(i.photos.front).toBe(m.data.id); expect((await fetch(`${horse.url}/media/${m.data.id}`, { headers: { cookie: horse.cookie } })).status).toBe(200);
  });
});
