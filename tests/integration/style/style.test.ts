import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { ctxOf, outfits } from '../../../shared/logic.ts';
import { lab } from '../../../shared/stylist.ts';
import type { State } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { signIn } from '../../fixtures/session.ts';

const { advise, coloursAt, freshAdvice, profileText } = await import(
  '../../../server/modules/style/stylist.ts'
);
let r: Dresser;
let dir: string;
let cookie = '';
let claude: FakeAI;
const call = async (method: any, url: string, body?: unknown) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(cookie && { cookie }) },
    ...(body !== undefined && { payload: body as any }),
  });
  return { status: x.statusCode, body: x.json(), headers: x.headers };
};
const state = async () => (await call('GET', '/api/state')).body as State;
beforeAll(async () => {
  claude = await startFakeAI();
  Object.assign(process.env, { ANTHROPIC_BASE_URL: claude.url });
});
afterAll(async () => {
  await claude.close();
});
beforeEach(async () => {
  claude.calls.length = 0;
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  cookie = '';
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  const { style } = await import('../../../server/modules/style/style.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core, style] });
  cookie = await signIn(r);
  await call('POST', '/api/sample');
});
afterEach(async () => {
  delete process.env.ANTHROPIC_API_KEY;
  await r.app.close();
  rmSync(dir, { recursive: true, force: true });
});

const SKIN = '#c89f7f';
const HAIR = '#3a2a22';
const EYE = '#6a4326';
const rgb = (h: string) => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
const off = (a: string, b: string) => Math.hypot(...lab(a).map((v, k) => v - lab(b)[k]));
/** A drawn head on a white wall, under a lamp with this tint (linear light). */
async function head(tint = [1, 1, 1]) {
  const lamp = (h: string) =>
    '#' +
    rgb(h)
      .map((v, k) => {
        const l = ((v / 255 + 0.055) / 1.055) ** 2.4 * tint[k];
        return Math.round(255 * Math.min(1, 1.055 * l ** (1 / 2.4) - 0.055))
          .toString(16)
          .padStart(2, '0');
      })
      .join('');
  const c = lamp;
  return sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500"><rect width="1200" height="1500" fill="${c('#e6e6e6')}"/><ellipse cx="600" cy="560" rx="330" ry="400" fill="${c(HAIR)}"/><ellipse cx="600" cy="760" rx="290" ry="390" fill="${c(SKIN)}"/><circle cx="480" cy="700" r="26" fill="${c(EYE)}"/><circle cx="480" cy="700" r="9" fill="#0a0a0a"/><circle cx="490" cy="692" r="4" fill="#fff"/><circle cx="430" cy="860" r="5" fill="#fff"/></svg>`,
    ),
  )
    .jpeg({ quality: 92 })
    .toBuffer();
}
const AT = {
  skin: [430 / 1200, 860 / 1500],
  hair: [600 / 1200, 240 / 1500],
  eyes: [463 / 1200, 700 / 1500],
  white: [80 / 1200, 100 / 1500],
} as const;
const pts = AT as any;
const addPhoto = async (kind: 'face' | 'front', buf: Buffer) => {
  const m = await r.media.save(buf, 'body');
  r.store.change(() => r.store.put('bodyphoto', { id: m.id, kind, at: Date.now() }));
  return m.id;
};

test('colours are measured in the photo, past shine and pupil', async () => {
  const c = await coloursAt(await head(), { skin: pts.skin, hair: pts.hair, eyes: pts.eyes });
  expect(off(c.skin!, SKIN)).toBeLessThan(3);
  expect(off(c.hair!, HAIR)).toBeLessThan(3);
  expect(off(c.eyes!, EYE)).toBeLessThan(8);
});
test('something white takes the yellow of a lamp out', async () => {
  const warm = await head([1, 0.78, 0.45]);
  const raw = await coloursAt(warm, { skin: pts.skin });
  const fixed = await coloursAt(warm, pts);
  expect(off(raw.skin!, SKIN)).toBeGreaterThan(12);
  expect(off(fixed.skin!, SKIN)).toBeLessThan(6);
});
test('tapping works without a key; finding the places needs one, and only points', async () => {
  const id = await addPhoto('face', await head());
  const own = await call('POST', '/api/style/colours', { photo: id, points: { skin: AT.skin } });
  expect(own.status).toBe(200);
  expect(own.body.data.hair).toBeUndefined();
  expect(claude.calls).toHaveLength(0);
  expect((await call('POST', '/api/style/colours', { photo: id })).status).toBe(409);
  process.env.ANTHROPIC_API_KEY = 'fake';
  const s = ([x, y]: readonly [number, number]) => ({ x, y });
  claude.answers['style:spots'] = {
    skin: s(AT.skin),
    hair: s(AT.hair),
    eye: s(AT.eyes),
    white: null,
    bald: false,
  };
  const got = await call('POST', '/api/style/colours', { photo: id });
  expect(off(got.body.data.skin, SKIN)).toBeLessThan(3);
  expect(off(got.body.data.hair, HAIR)).toBeLessThan(3);
  expect(claude.calls[0].images).toBe(1);
  expect((await state()).settings.look).toEqual({});
  claude.answers['style:spots'] = { skin: null, hair: null, eye: null, white: null, bald: null };
  expect((await call('POST', '/api/style/colours', { photo: id })).body.code).toBe('no_face');
});
const LOOK = {
  eyes: '#3b2418',
  skin: '#a07e56',
  hair: '#1d1a19',
  born: 2001,
  seems: 'younger',
  rules: [{ id: 'a', say: 'never', type: 'polo', at: 1 }],
};
const idea = (x: object) => ({
  type: 'knit',
  name: 'Rust merino crew',
  colour: 'Rust',
  hex: '#a9502a',
  texture: 'knit',
  pattern: 'plain',
  cut: 'straight',
  dressiness: 3,
  fibre: 'Merino wool',
  rain: false,
  why: 'Warm and strong enough for your dark eyes.',
  ...x,
});
test('advice knows the person, not who they are, and the rules have the last word', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  await call('PATCH', '/api/settings', {
    name: 'Wilhelmina',
    body: { height: 183, chest: 92, waist: 76 },
    look: LOOK,
  });
  await addPhoto('face', await head());
  claude.answers.style = {
    sum: 'Warm, deep colours suit you.',
    ideas: [
      idea({}),
      idea({ type: 'polo', name: 'Navy polo', hex: '#232d4b', texture: 'jersey' }),
      idea({ type: 'gilet', name: 'Padded gilet', hex: '#29324f', texture: 'twill' }),
      idea({ hex: 'reddish' }),
    ],
  };
  expect((await call('POST', '/api/style/advice', {})).status).toBe(200);
  await r.jobs.idle();
  const a = (await state()).advice!;
  expect(a.ideas.map(i => i.name)).toEqual(['Rust merino crew']);
  expect(a.why[a.ideas[0].id]).toBe('Warm and strong enough for your dark eyes');
  expect(a.sum).toBe('Warm, deep colours suit you.');
  const c = claude.calls[0];
  expect(c.images).toBe(0);
  expect(c.text).toMatch(/height 183 cm/);
  expect(c.text).toMatch(/looks younger/);
  expect(c.text).toMatch(/Will not wear: polo/i);
  expect(c.text).not.toMatch(/Wilhelmina|Uniqlo|£|GBP/);
  expect((await state()).notices).toEqual([]);
  // pictures only when asked for, and what was seen in them is kept for the next time
  await advise(r, { photos: true });
  expect(claude.calls.at(-1)!.images).toBe(1);
  await advise(r);
  expect(claude.calls.at(-1)!.images).toBe(0);
  expect(claude.calls.at(-1)!.text).toContain('Warm, deep colours suit you.');
});
test('advice is refreshed after two weeks and survives a bad day', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  expect(await freshAdvice(r)).toBeUndefined();
  expect(claude.calls).toHaveLength(0); // nobody asked for any yet
  claude.answers.style = { sum: 'One', ideas: [] };
  await advise(r);
  expect((await freshAdvice(r))!.sum).toBe('One');
  expect(claude.calls).toHaveLength(1);
  r.store.setKv('advice', { ...r.store.kv<any>('advice'), at: Date.now() - 15 * 864e5 });
  claude.odd.push({ status: 400 });
  expect((await freshAdvice(r))!.sum).toBe('One');
  claude.answers.style = { sum: 'Two', ideas: [] };
  expect((await freshAdvice(r))!.sum).toBe('Two');
  expect((await call('DELETE', '/api/style/advice')).status).toBe(200);
  expect((await state()).advice).toBeUndefined();
});
test('the profile is saved piece by piece, checked, and can be emptied again', async () => {
  await call('PATCH', '/api/settings', { look: { eyes: '#3b2418', tones: { navy: 0.5 } } });
  await call('PATCH', '/api/settings', { look: { born: 2001 } });
  expect((await state()).settings.look).toEqual({
    eyes: '#3b2418',
    tones: { navy: 0.5 },
    born: 2001,
  });
  await call('PATCH', '/api/settings', { look: { eyes: null } });
  expect((await state()).settings.look.eyes).toBeUndefined();
  for (const look of [
    { eyes: 'blue' },
    { born: 1700 },
    { tones: { mauve: 1 } },
    { rules: [{ id: 'a', say: 'maybe', at: 1 }] },
  ]) {
    expect((await call('PATCH', '/api/settings', { look })).status).toBe(400);
  }
  expect(profileText(r)).not.toMatch(/undefined|NaN|null/);
});

test('a tablet picks the same outfits without getting measurements, birth year or notes', async () => {
  await call('PATCH', '/api/settings', {
    dept: 'men',
    body: { height: 165, chest: 92, waist: 70, hip: 92, inseam: 70 },
    look: {
      eyes: '#5f83a6',
      skin: '#f3e7db',
      hair: '#c9a873',
      born: 2001,
      seems: 'younger',
      note: 'private words',
    },
  });
  const mine = await state();
  const { body } = await call('POST', '/api/tablets/code');
  const p = await r.app.inject({
    method: 'POST',
    url: '/api/tablets/pair',
    headers: { 'x-dresser': '1' },
    payload: { code: body.code, name: 'Hall' },
  });
  const x = await r.app.inject({
    method: 'GET',
    url: '/api/state',
    headers: { cookie: String(p.headers['set-cookie']).split(';')[0] },
  });
  const theirs = x.json() as State;
  expect(theirs.role).toBe('tablet');
  expect(theirs.settings.body).toEqual({});
  expect(x.body).not.toMatch(/private words|"born"|"seems"|"inseam":70/);
  expect(theirs.settings.look.derived?.shape).toMatchObject({ tall: 'short', legs: 'short' });
  for (const occ of ['casual', 'smartcasual', 'smartcasual'] as const) {
    const ids = (s: State) =>
      outfits(s.items, { ...ctxOf(s, occ), now: mine.now }, { n: 4 }).map(o => o.ids.join());
    expect(ids(theirs)).toEqual(ids(mine));
  }
});
