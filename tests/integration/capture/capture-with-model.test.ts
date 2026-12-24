// Labels and photos read with Claude, against the stand-in: agreement, difference, nothing readable, and Claude being away.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { LabelAnswer } from '../../../server/modules/capture/care-label/care-label.schema.ts';
import { stopLabel } from '../../../server/modules/capture/care-label/label-ocr.ts';
import { stopCutout } from '../../../server/modules/capture/cutout.ts';
import type { Fibre, Item, ItemPhotos } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { aLabelAnswer } from '../../fixtures/label.ts';

/** The files the built-in reader needs. They are not on every machine. */
const MODELS = join(import.meta.dirname, '../../../data/models');
const hasModels = existsSync(join(MODELS, 'ocr/eng.traineddata'));

let dresser: TestDresser;
let claude: FakeAI;

beforeEach(async () => {
  claude = await startFakeAI({ label: aLabelAnswer() });
  withEnv({
    MODELS_DIR: '/no-models-here',
    ANTHROPIC_BASE_URL: claude.url,
    ANTHROPIC_API_KEY: 'fake',
  });
  dresser = await startDresser({ modules: ['capture'], jobs: true });
});
afterEach(async () => {
  stopCutout();
  await stopLabel();
  await dresser.close();
  await claude.close();
});

const LABEL = [
  '98% COTTON',
  '2% ELASTANE',
  'MACHINE WASH 30°C',
  'DO NOT BLEACH',
  'DO NOT TUMBLE DRY',
  'SIZE M',
];

function pictureOf(lines: string[]) {
  const text = lines.map(
    (line, i) =>
      `<text x="70" y="${110 + i * 80}" font-family="Helvetica,Arial,sans-serif" font-size="46" fill="#222">${line}</text>`,
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${lines.length * 80 + 120}"><rect width="100%" height="100%" fill="#f4f1e8"/>${text.join('')}</svg>`;
  return sharp(Buffer.from(svg)).jpeg().toBuffer();
}

/** Stores a picture of these words and gives its id. */
async function savePicture(kind: string, lines = LABEL) {
  const { id } = await dresser.server.media.save(await pictureOf(lines), kind);
  return id;
}

async function addItem(details: Partial<Item>): Promise<Item> {
  const added = await dresser.post('/api/items', { type: 'tee', name: 'Tee', ...details });
  return added.body.data;
}

const scanLabel = async ({ id }: Item, lines = LABEL) =>
  dresser.post(`/api/items/${id}/label`, { media: await savePicture('label', lines) });

/** Makes a draft and waits until it is read. */
async function readDraft(photos: ItemPhotos) {
  const started = await dresser.post('/api/drafts', { photos });
  await dresser.jobsDone();
  return dresser.server.store.need('draft', started.body.data.id);
}

const claudeReads = (details: Partial<LabelAnswer>) =>
  Object.assign(claude.answers, { label: aLabelAnswer(details) });
const shellOf = (...fibres: Fibre[]): LabelAnswer['parts'] => [{ part: 'shell', fibres }];
const cottonAndElastane = (cotton: number, elastane: number) =>
  shellOf({ fibre: 'cotton', pct: cotton }, { fibre: 'elastane', pct: elastane });

describe('a label scanned for a garment', () => {
  // without the built-in reader to compare with, fibres read by Claude alone stay a guess, and a guess does not replace a sure reading
  const claudeReadsAll = () =>
    claudeReads({
      parts: cottonAndElastane(98, 2),
      wash: 'machine',
      temp: 30,
      tumble: false,
      iron: 'low',
      bleach: false,
      size: 'M',
    });

  it('does not replace what the person typed', async () => {
    claudeReadsAll();
    const comp: Fibre[] = [{ fibre: 'cotton', pct: 100 }];
    const item = await addItem({ comp, size: 'L', src: { comp: 'you', size: 'you' } });

    const scanned = await scanLabel(item);

    expect(scanned.body.data).toMatchObject({
      comp,
      size: 'L',
      src: { comp: 'you', size: 'you' },
      care: { wash: 'machine', temp: 30, iron: 1 },
    });
  });

  it('replaces what was scanned before', async () => {
    claudeReadsAll();
    const item = await addItem({ size: 'S', src: { size: 'label' } });

    const scanned = await scanLabel(item);

    expect(scanned.body.data).toMatchObject({ size: 'M', src: { size: 'label', comp: 'guess' } });
  });

  it('is shown to Claude once, as one picture', async () => {
    claudeReadsAll();

    await scanLabel(await addItem({}));

    const asked = claude.calls.filter(call => call.what === 'label');
    expect(asked).toHaveLength(1);
    expect(claude.calls[0].images).toBe(1);
  });
});

describe('a label on which Claude finds nothing', () => {
  it('is not blamed on the photo while the reading files are missing', async () => {
    const comp: Fibre[] = [{ fibre: 'wool', pct: 100 }];
    const item = await addItem({ comp, src: { comp: 'label' } });

    const scanned = await scanLabel(item);

    expect(scanned.status).toBe(409);
    expect(scanned.body.code).toBe('no_reader');
    expect(dresser.server.store.need('item', item.id).comp).toEqual(comp);
  });

  it('is not blamed on the photo in a draft either', async () => {
    const draft = await readDraft({ label: await savePicture('label') });

    expect(draft.notes).toEqual(['Label reading is not installed']);
  });

  it.skipIf(!hasModels)(
    'asks for a new photo when the reading files are there, and the item stays as it is',
    async () => {
      withEnv({ MODELS_DIR: MODELS });
      const item = await addItem({ size: 'M', src: { size: 'label' } });

      const scanned = await scanLabel(item, []);

      expect(scanned.status).toBe(422);
      expect(scanned.body.code).toBe('unreadable');
      expect(dresser.server.store.need('item', item.id).size).toBe('M');
    },
    40_000,
  );
});

describe('a draft read with Claude', () => {
  it('gets a type and a name, and only the doubts are asked', async () => {
    const draft = await readDraft({ front: await savePicture('front') });

    expect(draft).toMatchObject({
      state: 'ready',
      item: { type: 'shirt', name: 'Oxford shirt', src: { type: 'photo', name: 'guess' } },
    });
    expect(draft.unsure).toContain('name');
    expect(draft.unsure).not.toContain('type');
    expect(draft.item.comp).toBeUndefined();
  });

  it('still becomes ready when Claude refuses the key', async () => {
    withEnv({ ANTHROPIC_API_KEY: 'wrong' });

    const draft = await readDraft({
      front: await savePicture('front'),
      label: await savePicture('label'),
    });

    expect(draft.state).toBe('ready');
    expect(draft.unsure).toEqual(expect.arrayContaining(['type', 'name']));
    expect(draft.notes?.length).toBeGreaterThan(0);
  });
});

describe.skipIf(!hasModels)('the built-in reader and Claude', () => {
  beforeEach(() => withEnv({ MODELS_DIR: MODELS }));

  it('are sure when they agree', async () => {
    claudeReads({ parts: cottonAndElastane(98, 2) });

    const draft = await readDraft({ label: await savePicture('label') });

    expect(draft.item).toMatchObject({
      comp: [
        { fibre: 'cotton', pct: 98 },
        { fibre: 'elastane', pct: 2 },
      ],
      size: 'M',
      care: { wash: 'machine', temp: 30 },
      src: { comp: 'label' },
    });
    expect(draft.unsure).not.toContain('comp');
  }, 40_000);

  it('ask the person when they differ', async () => {
    claudeReads({ parts: cottonAndElastane(93, 7) });

    const draft = await readDraft({ label: await savePicture('label') });

    expect(draft.unsure).toContain('comp');
    expect(draft.either).toMatchObject([
      {
        k: 'comp',
        options: [{ text: '93% cotton, 7% elastane' }, { text: '98% cotton, 2% elastane' }],
      },
    ]);
  }, 40_000);
});
