// The manual of a washing machine: which pages are worth reading, and how two readings of them become one.
import { beforeAll, describe, expect, it } from 'vitest';
import { apart } from '../../../server/core/isolate.ts';
import { names } from '../../../server/modules/laundry/manual-finder/fetch-manual.ts';
import type { Read } from '../../../server/modules/laundry/manual-reader/manual-reader.schema.ts';
import { pagesFor } from '../../../server/modules/laundry/manual-reader/pages-to-read.ts';
import { settle } from '../../../server/modules/laundry/manual-reader/settle-readings.ts';
import { manualPdf, PROGRAMMES, READING } from '../../fakes/machine.ts';

/** The words on each page of the manual. */
let pages: string[];
const pagesOf = (pdf: Buffer) => apart('pages', new Uint8Array(pdf));

beforeAll(async () => {
  pages = await pagesOf(await manualPdf());
});

type ReadProgramme = Read['programmes'][number];
const programmeOf = (reading: Read, name: string) =>
  reading.programmes.find(one => one.name === name)!;
/** A reading that saw something else in some programmes. */
const readingWith = (differences: Record<string, Partial<ReadProgramme>>): Read => {
  const reading = structuredClone(READING);
  for (const [name, details] of Object.entries(differences)) {
    Object.assign(programmeOf(reading, name), details);
  }
  return reading;
};
/** One programme as it comes out of two readings. */
const settled = (name: string, first: Read, second: Read) =>
  settle(first, second, pages).programmes.find(one => one.name === name)!;

describe('The pages worth reading', () => {
  it('are the programme tables, the drawer, the settings and how to prepare laundry, in one language', () => {
    const chosen = pagesFor(pages);

    expect(chosen).toEqual(expect.arrayContaining([9, 10, 11, 14, 15, 16]));
    expect(Math.max(...chosen)).toBeLessThanOrEqual(20);
    expect(chosen.length).toBeLessThan(12);
  });

  it('are none when the PDF only holds pictures', async () => {
    const scan = await pagesOf(await manualPdf({ scan: true }));

    expect(pagesFor(scan)).toEqual([]);
  });
});

describe('Whether a manual names the machine', () => {
  it('is yes for the model, however it is written', () => {
    expect(names(pages, 'WX 840')).toBe('yes');
    expect(names(pages, 'wx-840/02')).toBe('yes');
  });

  it('is no for another model', () => {
    expect(names(pages, 'AB 1234')).toBe('no');
  });

  it('is only the family when the model is one of several', () => {
    const forSeveral = [...pages, 'For models WGB2560.. and others'];

    expect(names(forSeveral, 'WGB2560H0')).toBe('family');
  });

  it('is unknown when there are no words in it', () => {
    expect(names([''], 'WX 840')).toBe('unknown');
  });
});

describe('Two readings of what washes', () => {
  it('leave nothing to check when they agree with each other and with the page', () => {
    const machine = settle(READING, READING, pages);

    expect(machine.programmes.map(one => [one.name, one.unsure])).toEqual(
      PROGRAMMES.map(one => [one.name, []]),
    );
    expect(machine).toMatchObject({
      kg: 8,
      dryKg: 5,
      spins: [0, 400, 600, 800, 1000, 1200, 1400],
      drawer: { main: 'II', softener: 'III' },
    });
    expect(settled('Wool', READING, READING)).toMatchObject({
      temps: [0, 20, 30, 40],
      spin: 800,
      kg: 2,
      fabrics: ['wool', 'hand'],
      action: 'verymild',
      softener: false,
      page: 14,
    });
  });

  it('keep the gentler figure and ask when they differ', () => {
    const other = readingWith({ Wool: { maxSpin: 600, temps: [0, 20, 30], maxKg: 3 } });

    expect(settled('Wool', READING, other)).toMatchObject({
      spin: 600,
      temps: [0, 20, 30],
      kg: 2,
      unsure: ['temps', 'spin', 'kg'],
    });
  });

  it('only count for wool when both say so', () => {
    const other = readingWith({ Wool: { fabrics: ['delicate'] } });

    expect(settled('Wool', READING, other)).toMatchObject({ fabrics: [], unsure: ['fabrics'] });
  });

  it('are given away by the page when both are wrong in the same way', () => {
    const wrong = readingWith({ Delicates: { maxSpin: 1100, maxKg: 5 } });

    expect(settled('Delicates', wrong, wrong).unsure).toEqual(['spin', 'kg']);
  });

  it('drop a programme that only one of them saw and that is not on the page', () => {
    const invented = structuredClone(READING);
    invented.programmes.push({ ...invented.programmes[0], name: 'Turbo Plus' });

    expect(settled('Turbo Plus', invented, READING)).toBeUndefined();
  });

  it('keep a programme that only one of them saw when it is on the page, and ask', () => {
    const withoutWool = structuredClone(READING);
    withoutWool.programmes.splice(5, 1);

    expect(settled('Wool', withoutWool, READING).unsure).toContain('name');
  });

  it('take a printed range to cover the temperatures in between', () => {
    const range = readingWith({ Cottons: { temps: [0, 60, 90] }, 'Eco 40-60': { temps: [] } });

    expect(settled('Cottons', range, range)).toMatchObject({
      temps: [0, 20, 30, 40, 60, 90],
      unsure: [],
    });
    expect(settled('Eco 40-60', range, range).temps).toEqual([40]);
  });

  it('turn a maximum into the temperatures the machine has', () => {
    const maximum = readingWith({ Wool: { temps: [], maxTemp: 40 } });

    expect(settled('Wool', maximum, maximum)).toMatchObject({
      temps: [0, 20, 30, 40],
      unsure: [],
    });
  });
});

describe('Two readings of what dries', () => {
  it('take programme, heat, dryness, load and time from the table', () => {
    const cupboard = settled('Cupboard Dry', READING, READING);

    expect(cupboard).toMatchObject({
      use: 'dry',
      fabrics: ['cotton', 'towels'],
      action: 'normal',
      level: 'cupboard',
      kg: 5,
      minutes: 150,
      temps: [],
      page: 16,
    });
    expect(cupboard.spin).toBeUndefined();
    expect(settled('Low Heat Dry', READING, READING).action).toBe('mild');
    expect(settled('Wash and Dry 60', READING, READING)).toMatchObject({
      use: 'washdry',
      temps: [30, 40],
      kg: 1,
    });
  });

  it('assume the smaller load, the lower dryness and the higher heat where they differ, to be checked', () => {
    const other = readingWith({
      'Cupboard Dry': { maxKg: 4, dryness: 'extra' },
      'Low Heat Dry': { action: 'normal' },
    });

    expect(settled('Cupboard Dry', READING, other)).toMatchObject({
      kg: 4,
      level: 'cupboard',
      unsure: ['kg', 'level'],
    });
    expect(settled('Low Heat Dry', READING, other)).toMatchObject({
      action: 'normal',
      unsure: ['fabrics'],
    });
  });

  it('never use a programme to dry that only one of them says dries', () => {
    const other = readingWith({ 'Cupboard Dry': { dries: false } });

    expect(settled('Cupboard Dry', READING, other)).toMatchObject({
      use: 'other',
      unsure: ['fabrics'],
    });
  });

  it('never take a programme for a plain wash that one of them says dries as well', () => {
    const other = readingWith({ 'Wash and Dry 60': { dries: false } });

    expect(settled('Wash and Dry 60', READING, other).use).toBe('washdry');
  });

  it('mark a load that is not on the page', () => {
    const wrong = readingWith({ 'Cupboard Dry': { maxKg: 7 } });

    expect(settled('Cupboard Dry', wrong, wrong).unsure).toEqual(['kg']);
  });
});
