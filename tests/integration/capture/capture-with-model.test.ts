// Labels and photos read with Claude, against the stand-in: agreement, difference, nothing readable, and Claude being away.

import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as at } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import type { Draft, Item } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
let claude: FakeAI;
const keep = { ...process.env };
const MODELS = at(import.meta.dirname, '../../../data/models');
const there = existsSync(at(MODELS, 'ocr/eng.traineddata'));
const call = async (method: any, url: string, body?: unknown) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(cookie && { cookie }) },
    ...(body !== undefined && { payload: body as any }),
  });
  return { status: x.statusCode, body: x.json(), headers: x.headers };
};
const NONE = {
  text: null,
  parts: [],
  wash: null,
  temp: null,
  bars: null,
  tumble: null,
  iron: null,
  bleach: null,
  size: null,
  code: null,
  brand: null,
};
const shell = (...f: [string, number][]) => [
  { part: 'shell', fibres: f.map(([fibre, pct]) => ({ fibre, pct })) },
];
beforeEach(async () => {
  dir = mkdtempSync(at(tmpdir(), 'dresser-'));
  claude = await startFakeAI({ label: NONE });
  Object.assign(process.env, {
    MODELS_DIR: at(dir, 'none'),
    ANTHROPIC_BASE_URL: claude.url,
    ANTHROPIC_API_KEY: 'fake',
  });
  cookie = '';
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  const { capture } = await import('../../../server/modules/capture/capture.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core, capture] });
  cookie = await signIn(r);
  r.jobs.start();
});
afterEach(async () => {
  const [{ stopCutout }, { stopLabel }] = await Promise.all([
    import('../../../server/modules/capture/cutout.ts'),
    import('../../../server/modules/capture/care-label.ts'),
  ]);
  stopCutout();
  await stopLabel();
  await r.app.close();
  await claude.close();
  rmSync(dir, { recursive: true, force: true });
  process.env = { ...keep };
});
const picture = (text: string[]) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${text.length * 80 + 120}"><rect width="100%" height="100%" fill="#f4f1e8"/>${text.map((t, i) => `<text x="70" y="${110 + i * 80}" font-family="Helvetica,Arial,sans-serif" font-size="46" fill="#222">${t}</text>`).join('')}</svg>`,
    ),
  )
    .jpeg()
    .toBuffer();
const save = async (
  kind: string,
  text = [
    '98% COTTON',
    '2% ELASTANE',
    'MACHINE WASH 30°C',
    'DO NOT BLEACH',
    'DO NOT TUMBLE DRY',
    'SIZE M',
  ],
) => (await r.media.save(await picture(text), kind)).id;
const add = async (x: object) =>
  (await call('POST', '/api/items', { type: 'tee', name: 'Tee', ...x })).body.data as Item;
const scan = async (i: Item) =>
  call('POST', `/api/items/${i.id}/label`, { media: await save('label') });
const draft = async (photos: object) => {
  const d = (await call('POST', '/api/drafts', { photos })).body.data as Draft;
  await r.jobs.idle();
  return r.store.need('draft', d.id);
};

test('a label scanned now replaces the one scanned before, not what the person typed', async () => {
  const was = [{ fibre: 'cotton', pct: 100 }];
  Object.assign(claude.answers, {
    label: {
      ...NONE,
      parts: shell(['cotton', 98], ['elastane', 2]),
      wash: 'machine',
      temp: 30,
      tumble: false,
      iron: 'low',
      bleach: false,
      size: 'M',
    },
  });
  // without the built-in reader to compare with, fibres read by Claude alone stay a guess, and a guess does not replace a sure reading
  const typed = await scan(await add({ comp: was, size: 'L', src: { comp: 'you', size: 'you' } }));
  expect(typed.body.data).toMatchObject({
    comp: was,
    size: 'L',
    src: { comp: 'you', size: 'you' },
    care: { wash: 'machine', temp: 30, iron: 1 },
  });
  const old = await scan(await add({ size: 'S', src: { size: 'label' } }));
  expect(old.body.data).toMatchObject({ size: 'M', src: { size: 'label', comp: 'guess' } });
  expect(claude.calls.filter(c => c.what === 'label')).toHaveLength(2);
  expect(claude.calls[0].images).toBe(1);
});
test('without the reading files nothing is blamed on the photo, even when Claude finds nothing', async () => {
  const i = await add({ comp: [{ fibre: 'wool', pct: 100 }], src: { comp: 'label' } });
  const x = await scan(i);
  expect(x.status).toBe(409);
  expect(x.body.code).toBe('no_reader');
  expect(r.store.need('item', i.id).comp).toEqual([{ fibre: 'wool', pct: 100 }]);
  expect((await draft({ label: await save('label') })).notes).toEqual([
    'Label reading is not installed',
  ]);
});
test.skipIf(!there)(
  'with them, a blank label asks for a new photo and the item stays as it is',
  async () => {
    process.env.MODELS_DIR = MODELS;
    const i = await add({ size: 'M', src: { size: 'label' } });
    const x = await call('POST', `/api/items/${i.id}/label`, { media: await save('label', []) });
    expect(x.status).toBe(422);
    expect(x.body.code).toBe('unreadable');
    expect(r.store.need('item', i.id).size).toBe('M');
  },
  40_000,
);
test('Claude names the garment in a draft; only its doubts are asked', async () => {
  const d = await draft({ front: await save('front') });
  expect(d).toMatchObject({
    state: 'ready',
    item: { type: 'shirt', name: 'Oxford shirt', src: { type: 'photo', name: 'guess' } },
  });
  expect(d.unsure).toContain('name');
  expect(d.unsure).not.toContain('type');
  expect(d.item.comp).toBeUndefined();
});
test('when Claude refuses the key the draft still becomes ready', async () => {
  process.env.ANTHROPIC_API_KEY = 'wrong';
  const d = await draft({ front: await save('front'), label: await save('label') });
  expect(d.state).toBe('ready');
  expect(d.unsure).toEqual(expect.arrayContaining(['type', 'name']));
  expect(d.notes?.length).toBeGreaterThan(0);
});
test.skipIf(!there)(
  'the built-in reader and Claude: agreement is sure, a difference is asked about',
  async () => {
    process.env.MODELS_DIR = MODELS;
    const label = await save('label');
    Object.assign(claude.answers, {
      label: { ...NONE, parts: shell(['cotton', 98], ['elastane', 2]) },
    });
    const same = await draft({ label });
    expect(same.item).toMatchObject({
      comp: [
        { fibre: 'cotton', pct: 98 },
        { fibre: 'elastane', pct: 2 },
      ],
      size: 'M',
      care: { wash: 'machine', temp: 30 },
      src: { comp: 'label' },
    });
    expect(same.unsure).not.toContain('comp');
    Object.assign(claude.answers, {
      label: { ...NONE, parts: shell(['cotton', 93], ['elastane', 7]) },
    });
    const other = await draft({ label });
    expect(other.unsure).toContain('comp');
    expect(other.either).toMatchObject([
      {
        k: 'comp',
        options: [{ text: '93% cotton, 7% elastane' }, { text: '98% cotton, 2% elastane' }],
      },
    ]);
  },
  40_000,
);
