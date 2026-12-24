import { createECDH, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import type { Item, Plan, State } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { MACHINE } from '../../fakes/machine.ts';
import { startFakeWeather } from '../../fakes/weather.ts';
import { signIn } from '../../fixtures/session.ts';

const sent = vi.hoisted(() => ({
  list: [] as { endpoint: string; body: any; topic: string }[],
  fail: {} as Record<string, number>,
}));
// everything but the last step is the real library: a bad key or option would still throw
vi.mock('web-push', async load => {
  const w = await load<typeof import('web-push')>();
  return {
    ...w,
    sendNotification: async (s: any, body: any, o: any) => {
      const d = w.generateRequestDetails(s, body, o);
      if (sent.fail[s.endpoint]) {
        throw Object.assign(new Error('no'), { statusCode: sent.fail[s.endpoint] });
      }
      sent.list.push({
        endpoint: s.endpoint,
        body: JSON.parse(body),
        topic: String(d.headers.Topic),
      });
      return { statusCode: 201, body: '', headers: {} };
    },
  };
});
const { notify, unnotify } = await import('../../../server/modules/notifications/notifications.ts');
const { tick } = await import('../../../server/modules/planning/reminders.ts');
const { occasionOf, readCalendar, syncCalendar, tripTo } = await import(
  '../../../server/modules/planning/calendar.ts'
);

let r: Dresser;
let dir: string;
let cookie = '';
let sky: Awaited<ReturnType<typeof startFakeWeather>>;
let claude: FakeAI;
let ics: { url: string; body: string; status: number; close: () => void };
const posts: any[] = [];
const DAY = 864e5;
const HOUR = 36e5;
const call = async (method: any, url: string, body?: unknown, c = cookie) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(c && { cookie: c }) },
    ...(body !== undefined && { payload: body as any }),
  });
  return {
    status: x.statusCode,
    body: x.headers['content-type']?.toString().includes('json') ? x.json() : x.body,
    headers: x.headers,
  };
};
const state = async () => (await call('GET', '/api/state')).body as State;
const note = async (k: RegExp) => (await state()).notices.filter(n => k.test(n.key));
/** Tuesday 22 December 2026, 11:00 unless told otherwise. */
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
const clock = (d: number, h: number, m = 0) => vi.setSystemTime(at(d, h, m));
beforeAll(async () => {
  sky = await startFakeWeather();
  claude = await startFakeAI();
  const s = http.createServer(async (q, a) => {
    if (q.method === 'POST') {
      let b = '';
      for await (const c of q) {
        b += c;
      }
      posts.push({ url: q.url, auth: q.headers.authorization, ...JSON.parse(b) });
      return a.end('{}');
    }
    a.writeHead(ics.status, { 'content-type': 'text/calendar' });
    a.end(ics.body);
  });
  await new Promise<void>(ok => s.listen(0, '127.0.0.1', ok));
  ics = {
    url: `http://127.0.0.1:${(s.address() as AddressInfo).port}`,
    body: '',
    status: 200,
    close: () => s.close(),
  };
  Object.assign(process.env, {
    OPEN_METEO_BASE_URL: sky.url,
    GEOCODE_BASE_URL: sky.url,
    ANTHROPIC_BASE_URL: claude.url,
    DRESSER_ALLOW_PRIVATE_FETCH: '1',
  });
});
afterAll(async () => {
  await sky.close();
  await claude.close();
  ics.close();
});
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  clock(22, 11);
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  cookie = '';
  sent.list = [];
  sent.fail = {};
  posts.length = 0;
  claude.calls.length = 0;
  sky.calls.length = 0;
  Object.assign(sky.sky, { temp: 7, rain: 0, past: 15, pastRain: 0, down: false });
  ics.status = 200;
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  const { planner } = await import('../../../server/modules/planning/planning.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core, planner] });
  cookie = await signIn(r);
});
afterEach(async () => {
  delete process.env.ANTHROPIC_API_KEY;
  await r.app.close();
  rmSync(dir, { recursive: true, force: true });
  vi.useRealTimers();
  delete process.env.DRESSER_URL;
});
const london = { name: 'London', lat: 51.5085, lon: -0.1257 };
const phone = (n = 1) => {
  const e = createECDH('prime256v1');
  e.generateKeys();
  return {
    endpoint: `https://push.example.com/${n}`,
    keys: {
      p256dh: e.getPublicKey().toString('base64url'),
      auth: randomBytes(16).toString('base64url'),
    },
  };
};

/* ---------- weather ---------- */
test('choosing a place brings 14 days of weather, and a failure keeps the last good one', async () => {
  await call('PATCH', '/api/settings', { place: london });
  await r.jobs.idle();
  let s = await state();
  expect(s.forecast).toMatchObject({ place: 'London', now: { temp: 7, feels: 5, rain: false } });
  expect(s.forecast!.days).toHaveLength(14);
  expect(s.forecast!.days[0]).toMatchObject({ date: '2026-12-22', min: 4, max: 10, rain: 0 });
  expect(s.forecast!.hours).toHaveLength(14 * 24 - 1);
  expect(s.forecast!.hours[0].at).toBeGreaterThan(1e12);
  expect(sky.calls[0]).toContain('latitude=51.51&longitude=-0.13'); // rounded, not a home address
  sky.sky.down = true;
  await call('POST', '/api/weather/refresh');
  await new Promise(f => setTimeout(f, 100));
  s = await state();
  expect(s.forecast!.place).toBe('London');
  expect(s.integrations.find(i => i.id === 'weather')!.state).toBe('error');
  // the weather of another town is worse than none
  await call('PATCH', '/api/settings', { place: { name: 'Oslo', lat: 59.91, lon: 10.75 } });
  await new Promise(f => setTimeout(f, 100));
  expect((await state()).forecast).toBeNull();
});
test('places can be found by name', async () => {
  const p = (await call('GET', '/api/places?q=lis')).body.data;
  expect(p[0]).toMatchObject({ name: 'Lisbon', country: 'Portugal', lat: 38.72509, lon: -9.1498 });
  expect(p).toHaveLength(2);
  expect((await call('GET', '/api/places?q=x')).body.data).toEqual([]);
});
test('trips get the forecast when it reaches that far, otherwise the usual, and a number the person typed is never touched', async () => {
  sky.sky.rain = 0.2;
  const near = await call('GET', `/api/weather/trip?lat=38.72&lon=-9.14&from=${at(26, 8)}&days=4`);
  const far = await call(
    'GET',
    `/api/weather/trip?lat=38.72&lon=-9.14&from=${at(26, 8) + 90 * DAY}&days=4`,
  );
  expect(near.body.data).toEqual({ temp: 7, min: 4, max: 10, rain: true, kind: 'forecast' });
  expect(far.body.data).toEqual({ temp: 15, min: 10, max: 18, rain: false, kind: 'usual' });
  await call('POST', '/api/trips', {
    place: 'Lisbon',
    lat: 38.72,
    lon: -9.14,
    from: at(28, 8),
    days: 4,
  });
  await call('POST', '/api/trips', {
    place: 'Oslo',
    lat: 59.9,
    lon: 10.7,
    from: at(28, 8),
    days: 3,
    temp: -5,
  });
  await call('POST', '/api/trips', { place: 'Nowhere', from: at(28, 8), days: 3 });
  r.jobs.add('weather');
  await r.jobs.idle();
  let t = (await state()).trips;
  const get = (p: string) => t.find(x => x.place === p)!;
  expect(get('Lisbon')).toMatchObject({ temp: 7, rain: true, weather: { kind: 'forecast' } });
  expect(get('Oslo').temp).toBe(-5);
  expect(get('Nowhere').temp).toBeUndefined();
  sky.sky.temp = 12;
  clock(22, 16);
  r.jobs.add('weather');
  await r.jobs.idle();
  t = (await state()).trips;
  expect(get('Lisbon').temp).toBe(12);
  await call('PATCH', '/api/trips/' + get('Lisbon').id, { temp: 20 });
  clock(22, 21);
  sky.sky.temp = 9;
  r.jobs.add('weather');
  await r.jobs.idle();
  t = (await state()).trips;
  expect(get('Lisbon').temp).toBe(20);
  expect(get('Oslo').temp).toBe(-5);
  // the trip form sends back the numbers it was shown: those stay ours
  const shown = (
    await call('GET', `/api/weather/trip?lat=52.52&lon=13.41&from=${at(27, 8)}&days=2`)
  ).body.data;
  await call('POST', '/api/trips', {
    place: 'Berlin',
    lat: 52.52,
    lon: 13.41,
    from: at(27, 8),
    days: 2,
    temp: shown.temp,
    rain: shown.rain,
  });
  r.jobs.add('weather');
  await r.jobs.idle();
  sky.sky.temp = 3;
  clock(23, 9);
  r.jobs.add('weather');
  await r.jobs.idle();
  t = (await state()).trips;
  expect(get('Berlin')).toMatchObject({ temp: 3, weather: { kind: 'forecast' } });
});

/* ---------- calendar ---------- */
const ev = (...l: string[]) =>
  ['BEGIN:VEVENT', 'DTSTAMP:20261201T000000Z', ...l, 'END:VEVENT'].join('\r\n');
const cal = (...e: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:x', ...e, 'END:VCALENDAR'].join('\r\n');
const BOOK = cal(
  ev(
    'UID:gym',
    'SUMMARY:Gym',
    'DTSTART;TZID=Europe/London:20261201T180000',
    'DTEND;TZID=Europe/London:20261201T190000',
    'RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270107T000000Z',
    'EXDATE;TZID=Europe/London:20261229T180000',
  ),
  ev(
    'UID:gym',
    'SUMMARY:Gym',
    'RECURRENCE-ID;TZID=Europe/London:20270105T180000',
    'DTSTART;TZID=Europe/London:20270106T200000',
    'DTEND;TZID=Europe/London:20270106T210000',
  ),
  ev(
    'UID:dinner',
    'SUMMARY:Dinner with Sam',
    'DTSTART:20261224T193000Z',
    'DTEND:20261224T220000Z',
    'LOCATION:Brat\\, London',
    'ATTENDEE:mailto:sam@example.com',
    'DESCRIPTION:secret',
  ),
  ev(
    'UID:gone',
    'SUMMARY:Client meeting',
    'STATUS:CANCELLED',
    'DTSTART:20261223T100000Z',
    'DTEND:20261223T110000Z',
  ),
  ev('UID:standup', 'SUMMARY:Team meeting', 'DTSTART:20261223T090000Z', 'DTEND:20261223T093000Z'),
  ev('UID:second', 'SUMMARY:Interview', 'DTSTART:20261223T140000Z', 'DTEND:20261223T150000Z'),
  ev(
    'UID:bday',
    "SUMMARY:Anna's birthday",
    'DTSTART;VALUE=DATE:20261226',
    'DTEND;VALUE=DATE:20261227',
  ),
  ev(
    'UID:wed',
    'SUMMARY:Wedding of Jo and Max',
    'DTSTART;VALUE=DATE:20270102',
    'DTEND;VALUE=DATE:20270103',
  ),
  ev('UID:lis', 'SUMMARY:Lisbon', 'DTSTART;VALUE=DATE:20270108', 'DTEND;VALUE=DATE:20270112'),
  ev('UID:odd', 'SUMMARY:Fitting with Rosa', 'DTSTART:20261230T100000Z', 'DTEND:20261230T110000Z'),
  ev('UID:late', 'SUMMARY:Dinner in March', 'DTSTART:20270301T190000Z'),
);
const plans = () =>
  r.store
    .all('plan')
    .filter(p => p.source === 'calendar')
    .sort((a, b) => a.at - b.at);
const connect = async () => {
  ics.body = BOOK;
  r.store.change(() => r.store.setSettings({ calendars: [ics.url + '/secret.ics'] }));
  await syncCalendar(r);
};
test('the calendar becomes plans: repeats, moved, cancelled, all-day, and only what clothes matter for', async () => {
  await connect();
  expect(plans().map(p => [p.title, p.occ, new Date(p.at).toISOString()])).toEqual([
    ['Gym', 'sporty', '2026-12-22T18:00:00.000Z'],
    ['Team meeting', 'smartcasual', '2026-12-23T09:00:00.000Z'],
    ['Dinner with Sam', 'smartcasual', '2026-12-24T19:30:00.000Z'],
    ['Wedding of Jo and Max', 'smart', new Date(2027, 0, 2, 12).toISOString()],
    ['Gym', 'sporty', '2027-01-06T20:00:00.000Z'],
  ]);
  expect(plans()[2].place).toBe('Brat');
  expect((await state()).trips).toHaveLength(0);
  const [n] = await note(/^trip-suggest/);
  expect(n).toMatchObject({ title: 'Pack for Lisbon?', link: '#plan', kind: 'trip' });
  await call('POST', `/api/notices/${n.id}/dismiss`);
  await syncCalendar(r);
  expect(await note(/^trip-suggest/)).toHaveLength(0);
  expect((await state()).integrations.find(i => i.id === 'calendar')).toMatchObject({
    state: 'on',
  });
});
test('what the person changed or removed survives the next sync, and vanished events go', async () => {
  await connect();
  const [gym, team, dinner] = plans();
  await call('PATCH', '/api/plans/' + dinner.id, { occ: 'smartcasual', at: dinner.at - HOUR });
  await call('DELETE', '/api/plans/' + team.id);
  ics.body = BOOK.replace('20261224T193000Z', '20261225T183000Z').replace(
    /BEGIN:VEVENT\r\n[^\r]*\r\nUID:wed[\s\S]*?END:VEVENT\r\n/,
    '',
  );
  await syncCalendar(r);
  const now = plans();
  expect(now.find(p => p.id === dinner.id)).toMatchObject({
    occ: 'smartcasual',
    at: Date.UTC(2026, 11, 25, 17, 30),
  });
  expect(now.find(p => p.id === team.id)!.hidden).toBe(true);
  expect(now.some(p => p.occ === 'smart')).toBe(false);
  expect(now.some(p => p.id === gym.id)).toBe(true);
  // a calendar that does not answer proves nothing
  ics.status = 500;
  await syncCalendar(r);
  expect(plans()).toHaveLength(now.length);
  const i = (await state()).integrations.find(x => x.id === 'calendar')!;
  expect(i.state).toBe('error');
  expect(i.detail).not.toContain('127.0.0.1');
  ics.status = 200;
  ics.body = '<html>hello</html>';
  await syncCalendar(r);
  expect((await state()).integrations.find(x => x.id === 'calendar')!.detail).toMatch(
    /not a calendar/,
  );
  await call('PATCH', '/api/settings', { calendars: [] });
  await r.jobs.idle();
  expect(plans()).toHaveLength(0);
});
test('a meeting and a dinner on one day are two plans, two meetings are one', async () => {
  ics.body = cal(
    ev('UID:m1', 'DTSTART:20261228T100000Z', 'DTEND:20261228T110000Z', 'SUMMARY:Client meeting'),
    ev('UID:m2', 'DTSTART:20261228T130000Z', 'DTEND:20261228T140000Z', 'SUMMARY:Meeting with Jo'),
    ev('UID:d1', 'DTSTART:20261228T190000Z', 'DTEND:20261228T210000Z', 'SUMMARY:Dinner with Anna'),
  );
  r.store.change(() => r.store.setSettings({ calendars: [ics.url + '/secret.ics'] }));
  await syncCalendar(r);
  await syncCalendar(r);
  expect(
    plans()
      .filter(p => p.uid && ['m1', 'm2', 'd1'].some(x => p.uid!.includes(x)))
      .map(p => p.title),
  ).toEqual(['Client meeting', 'Dinner with Anna']);
});
test('unknown titles go to Claude once, and nothing but the title does', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  claude.answers.calendar = { events: [{ n: 0, occasion: 'smart' }] };
  await connect();
  expect(plans().find(p => p.title === 'Fitting with Rosa')?.occ).toBe('smart');
  const asked = claude.calls.filter(c => c.what === 'calendar');
  expect(asked).toHaveLength(1);
  expect(asked[0].text).toContain('fitting with rosa');
  expect(JSON.stringify(asked[0].body)).not.toMatch(/sam@example|secret|Brat|dinner with sam/i);
  await syncCalendar(r);
  expect(claude.calls.filter(c => c.what === 'calendar')).toHaveLength(1);
});
test('words that only look like an occasion', () => {
  for (const t of [
    'Working from home',
    'Due date: tax return',
    'Zoom call with client',
    'Cancelled: dinner',
    'Smart meter reading',
    'Third-party review',
    'Walk the dog',
    'Bin collection',
  ]) {
    expect([t, occasionOf(t) || false]).toEqual([t, false]);
  }
  expect(occasionOf('Date night')).toBe('smartcasual');
  expect(occasionOf("Tom's birthday")).toBe('smartcasual');
  expect(occasionOf("Tom's birthday", true)).toBe(false);
  expect(occasionOf('Lunch with friends')).toBe('casual');
  const e = (title: string, days = 3, allDay = true, where?: string) => ({
    title,
    at: at(26, 0),
    end: at(26 + days, 0),
    allDay,
    where,
  });
  expect(tripTo(e('Flight to Porto'))).toBe('Porto');
  expect(tripTo(e('trip to oslo'))).toBe('Oslo');
  expect(tripTo(e('Hotel Sonne', 2, true, 'Berlin, Germany'))).toBe('Berlin');
  expect(tripTo(e('Holiday'))).toBe('');
  for (const t of ['Sprint 14', 'Easter', 'Georgia visiting', 'Annual planning']) {
    expect([t, tripTo(e(t))]).toEqual([t, null]);
  }
  expect(tripTo(e('Lisbon', 1))).toBeNull();
  expect(tripTo(e('Lisbon', 3, false))).toBeNull();
  expect(readCalendar('BEGIN:VCALENDAR\r\nEND:VCALENDAR', at(1, 0), at(30, 0))).toEqual([]);
});

/* ---------- ask ---------- */
test('rules answer first, Claude only when they find no occasion', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  claude.answers.ask = { occasion: 'smart', dayOffset: 2, hour: 20, feel: 'cold' };
  expect(
    (await call('POST', '/api/ask', { text: 'dinner on friday at 8, -2 degrees' })).body.data,
  ).toMatchObject({ occ: 'smartcasual', at: at(25, 20), temp: -2 });
  expect(claude.calls).toHaveLength(0);
  expect(
    (await call('POST', '/api/ask', { text: 'my cousin is getting married' })).body.data,
  ).toMatchObject({ occ: 'smart', at: at(24, 20), temp: 4 });
  expect(claude.calls).toHaveLength(1);
  claude.odd.push({ status: 400 });
  expect((await call('POST', '/api/ask', { text: 'something nice' })).body.data).toMatchObject({
    occ: null,
    at: null,
  });
  expect((await call('POST', '/api/ask', { text: ' ' })).status).toBe(400);
});

/* ---------- notices and phones ---------- */
const N = (key: string, o: object = {}) => ({
  key,
  kind: 'wash' as const,
  title: 'T ' + key,
  link: '#laundry',
  ...o,
});
test('one notice per key, one push per key, three a day, none at night', async () => {
  process.env.DRESSER_URL = 'https://dresser.example.com/';
  expect((await call('POST', '/api/push/test')).status).toBe(409);
  expect(
    (await call('POST', '/api/push/subscribe', { ...phone(), endpoint: 'https://192.168.1.4/x' }))
      .status,
  ).toBe(400);
  const key = (await call('GET', '/api/push/key')).body.data.key;
  expect((await call('GET', '/api/push/key')).body.data.key).toBe(key);
  expect((await call('POST', '/api/push/subscribe', phone())).status).toBe(200);
  await notify(r, N('a', { body: 'one' }), { push: true });
  await notify(r, N('a', { body: 'two' }), { push: true });
  expect((await note(/^a$/)).map(n => n.body)).toEqual(['two']);
  expect(sent.list).toHaveLength(1);
  expect(sent.list[0].body).toMatchObject({
    title: 'T a',
    body: 'one',
    link: '#laundry',
    url: 'https://dresser.example.com/#laundry',
    tag: 'a',
  });
  await notify(r, N('b'), { push: true });
  await notify(r, N('deal', { kind: 'deal' }), { push: true });
  expect(sent.list).toHaveLength(2);
  await notify(r, N('c'), { push: true });
  await notify(r, N('d'), { push: true });
  expect(sent.list.map(x => x.body.tag)).toEqual(['a', 'b', 'c']);
  clock(22, 23);
  await notify(r, N('night'), { push: true });
  await notify(r, N('stale'), { push: true });
  unnotify(r, 'stale');
  clock(23, 7);
  await tick(r);
  expect(sent.list).toHaveLength(3);
  clock(23, 7, 40);
  await tick(r);
  expect(sent.list.slice(3).map(x => x.body.tag)).toEqual(['night']);
  expect((await call('GET', '/api/push/key', undefined, '')).status).toBe(401);
});
test('dead phones are forgotten, ntfy gets an absolute link, and a password in its address stays out of sight', async () => {
  process.env.DRESSER_URL = 'https://dresser.example.com';
  await call('POST', '/api/push/subscribe', phone(1));
  await call('POST', '/api/push/subscribe', { subscription: phone(2) });
  sent.fail['https://push.example.com/1'] = 410;
  await call('PATCH', '/api/settings', { ntfy: ics.url.replace('//', '//me:pw@') + '/my-topic' });
  expect((await call('POST', '/api/push/test')).body.data.sent).toBe(2);
  expect(r.store.kv<any[]>('push:subs')!.map(s => s.endpoint)).toEqual([
    'https://push.example.com/2',
  ]);
  expect(posts[0]).toMatchObject({
    url: '/',
    topic: 'my-topic',
    title: 'Notifications work',
    click: 'https://dresser.example.com/#today',
    auth: 'Basic ' + Buffer.from('me:pw').toString('base64'),
  });
  await call('DELETE', '/api/push/subscribe', { endpoint: 'https://push.example.com/2' });
  expect((await state()).integrations.find(i => i.id === 'push')!.state).toBe('off');
});

/* ---------- reminders ---------- */
const item = (o: Partial<Item>): Item => ({
  id: 'x',
  type: 'tee',
  name: 'Tee',
  brand: '',
  colour: 'White',
  hex: '#ffffff',
  pattern: 'plain',
  texture: 'jersey',
  size: 'M',
  comp: [{ fibre: 'cotton', pct: 100 }],
  tags: [],
  status: 'ready',
  wears: 0,
  total: 1,
  photos: {},
  src: {},
  created: 1,
  updated: 1,
  last: 1,
  ...o,
});
/** The only shirt fit for a date is in the basket. */
const dirtyShirt = (plan: Partial<Plan> = {}) =>
  r.store.change(() => {
    for (const i of [
      item({
        id: 'shirt',
        type: 'shirt',
        name: 'Oxford shirt',
        texture: 'oxford',
        f: 4,
        status: 'basket',
        wears: 2,
      }),
      item({
        id: 'jeans',
        type: 'jeans',
        name: 'Slim jeans',
        colour: 'Black',
        hex: '#1b1c20',
        f: 3.2,
      }),
      item({
        id: 'boots',
        type: 'boot',
        name: 'Chelsea boots',
        colour: 'Brown',
        hex: '#5a3521',
        f: 3.5,
      }),
      item({
        id: 'coat',
        type: 'coat',
        name: 'Overcoat',
        colour: 'Charcoal',
        hex: '#3b3d42',
        f: 4,
      }),
    ]) {
      r.store.put('item', i);
    }
    r.store.put('plan', {
      id: 'p',
      title: 'Dinner date',
      occ: 'smartcasual',
      at: at(25, 19, 30),
      source: 'you',
      ...plan,
    });
  });
test('the shirt for Friday: warned the evening before the deadline, again two hours before, and taken back once it is washing', async () => {
  await call('POST', '/api/push/subscribe', phone());
  dirtyShirt();
  await tick(r);
  expect(await note(/^wash/)).toHaveLength(0); // deadline is Thursday 20:00 or so, nothing to say yet
  clock(23, 17, 50);
  await tick(r);
  expect(await note(/^wash/)).toHaveLength(0);
  clock(23, 18, 5);
  await tick(r);
  let n = await note(/^wash/);
  expect(n).toHaveLength(1);
  expect(n[0]).toMatchObject({
    title: 'Wash the white Oxford shirt today',
    body: 'You need it for Dinner date on Friday.',
    link: '#laundry',
  });
  expect(sent.list).toHaveLength(1);
  await tick(r);
  clock(23, 20);
  await tick(r);
  expect(sent.list).toHaveLength(1);
  const by = n[0].due!;
  vi.setSystemTime(by - 2.5 * HOUR);
  await tick(r);
  expect(sent.list).toHaveLength(1);
  vi.setSystemTime(by - 1.9 * HOUR);
  await tick(r);
  n = await note(/^wash/);
  expect(n).toHaveLength(1);
  expect(n[0].title).toMatch(/^Start the wash by \d\d:00$/);
  expect(n[0].body).toContain('white Oxford shirt');
  expect(sent.list).toHaveLength(2);
  // with the machine on file it says what to select
  r.store.change(() => r.store.setKv('machine', MACHINE));
  await tick(r);
  expect((await note(/^wash/))[0].body).toMatch(
    /(Cottons|Easy Care) · \d0° · \d+ rpm · [\dh ]+\.$/,
  );
  r.store.change(() => r.store.setKv('machine', null));
  await call('POST', '/api/laundry/start', { load: 'light' });
  await new Promise(f => setTimeout(f, 900));
  expect(await note(/^wash/)).toHaveLength(0);
  vi.setSystemTime(Date.now() + 2.1 * HOUR);
  await tick(r);
  n = await note(/^hang/);
  expect(n[0]).toMatchObject({ title: 'Hang up the lights' });
  await call('POST', '/api/laundry/dry', { ids: ['shirt'] });
  await tick(r);
  expect(await note(/^hang/)).toHaveLength(0);
});
test('a shirt worn for one plan and needed for the next: nothing before it was worn, a reminder after', async () => {
  dirtyShirt({ id: 'p2', at: at(26, 19, 30) });
  r.store.change(() => {
    r.store.put('item', { ...r.store.get('item', 'shirt')!, status: 'ready', wears: 0 });
    r.store.put('plan', {
      id: 'p1',
      title: 'First date',
      occ: 'smartcasual',
      at: at(24, 19),
      source: 'you',
    });
  });
  for (const [d, h] of [
    [23, 18],
    [24, 12],
    [24, 18],
  ]) {
    clock(d, h, 10);
    await tick(r);
    expect(await note(/^(wash|clean)/), `${d} ${h}:00`).toHaveLength(0);
  }
  clock(24, 19);
  await call('POST', '/api/wear', {
    ids: ['shirt', 'jeans', 'boots'],
    occ: 'smartcasual',
    planId: 'p1',
  });
  clock(24, 21);
  await tick(r);
  expect(await note(/^wash/)).toHaveLength(0);
  await call('POST', '/api/return', {});
  clock(25, 9);
  await tick(r);
  expect((await note(/^wash/))[0]).toMatchObject({
    title: expect.stringMatching(/^Wash the white Oxford shirt/),
    body: 'You need it for Dinner date tomorrow.',
  });
});
test('nothing at night, nothing about laundry while away', async () => {
  dirtyShirt({ at: at(23, 23) });
  clock(22, 23);
  await tick(r);
  expect((await state()).notices).toHaveLength(0);
  clock(23, 9);
  r.store.change(() =>
    r.store.put('trip', {
      id: 't',
      place: 'Oslo',
      from: at(22, 8),
      days: 4,
      acts: [],
      packed: [],
      state: 'away',
    }),
  );
  await tick(r);
  expect(await note(/^(wash|basket|hang)/)).toHaveLength(0);
});
test('a full basket is mentioned on wash days only', async () => {
  r.store.change(() => {
    for (let i = 0; i < 14; i++) {
      r.store.put(
        'item',
        item({
          id: 'b' + i,
          hex: '#222222',
          type: i % 2 ? 'hoodie' : 'tee',
          status: 'basket',
          wears: 1,
        }),
      );
    }
    r.store.setSettings({ washDays: [3, 6] });
  });
  await tick(r);
  expect(await note(/^basket/)).toHaveLength(0);
  clock(23, 9, 5);
  await tick(r);
  expect((await note(/^basket/))[0]).toMatchObject({
    title: 'Darks make a full load',
    body: '14 things in the basket, and today is a wash day.',
  });
  clock(24, 9, 5);
  await tick(r);
  expect(await note(/^basket/)).toHaveLength(0);
  clock(26, 9, 5);
  await tick(r);
  expect(await note(/^basket/)).toHaveLength(1);
});
test('with wash days a wash for a plan is asked for on the last one that is early enough, and at once when there is none', async () => {
  dirtyShirt({ at: at(27, 19) });
  r.store.change(() => r.store.setSettings({ washDays: [3, 4] })); // the 23rd and 24th; the 22nd is a Tuesday
  for (const d of [22, 23]) {
    clock(d, 10);
    await tick(r);
    expect(await note(/^wash/), String(d)).toHaveLength(0);
  }
  clock(24, 9, 5);
  await tick(r);
  expect(await note(/^wash1/)).toHaveLength(1);
  r.store.change(() => r.store.setSettings({ washDays: [1] }));
  clock(22, 10);
  await tick(r);
  expect(await note(/^wash1/)).toHaveLength(1);
});
test('the morning outfit with the weather, and packing the evening before', async () => {
  await call('PATCH', '/api/settings', { place: london, morning: true });
  await r.jobs.idle();
  dirtyShirt({ at: at(23, 9) });
  r.store.change(() => {
    r.store.put('item', { ...r.store.get('item', 'shirt')!, status: 'ready', wears: 0 });
    r.store.put('trip', {
      id: 't',
      place: 'Lisbon',
      from: at(24, 8),
      days: 2,
      acts: ['smartcasual'],
      packed: [],
      temp: 14,
      rain: false,
    });
  });
  clock(23, 7, 45);
  await tick(r);
  expect((await note(/^morning/))[0]).toMatchObject({
    body: expect.stringMatching(/^-?\d+° and dry\. Dinner date at 09:00\.$/),
    link: '#today',
  });
  expect(await note(/^pack/)).toHaveLength(0);
  await call('POST', '/api/wear', { ids: ['shirt', 'jeans', 'boots'], occ: 'smartcasual' });
  clock(23, 18, 10);
  await tick(r);
  expect(await note(/^morning/)).toHaveLength(0);
  expect((await note(/^pack/))[0].body).toMatch(
    /^\d+ things, 14° and dry\. You leave tomorrow at 08:00\.$/,
  );
});
