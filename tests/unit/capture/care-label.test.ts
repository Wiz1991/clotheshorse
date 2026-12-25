// What a label says, in eight languages, and what is made of two readings that differ.
import { expect, test } from 'vitest';
import {
  careOf,
  codeOf,
  composition,
  fibreOf,
  parseLabel,
  sizeOf,
} from '../../../server/modules/capture/care-label/label-text.ts';
import { merge } from '../../../server/modules/capture/care-label/merge-readings.ts';
import { validEan } from '../../../server/modules/capture/codes.ts';

const main = (t: string) => composition(t)[0];
const fibres = (t: string) => Object.fromEntries(main(t)?.comp.map(c => [c.fibre, c.pct]) ?? []);

test.each([
  ['98% COTTON 2% ELASTANE', { cotton: 98, elastane: 2 }],
  ['95% coton\n5% élasthanne', { cotton: 95, elastane: 5 }],
  ['60% Baumwolle 40% Polyester', { cotton: 60, polyester: 40 }],
  ['97% algodón 3% elastano', { cotton: 97, elastane: 3 }],
  ['70% lana 30% seta', { wool: 70, silk: 30 }],
  ['92% poliamida 8% elastano', { polyamide: 92, elastane: 8 }],
  ['80% katoen 20% wol', { cotton: 80, wool: 20 }],
  ['80% wełny, 20% poliamidu', { wool: 80, polyamide: 20 }],
  ['BAWEŁNA 95% ELASTAN 5%', { cotton: 95, elastane: 5 }],
  ['70% wiskoza 30% len', { viscose: 70, linen: 30 }],
])('%s', (t, want) => {
  expect(fibres(t)).toEqual(want);
  expect(main(t).whole).toBe(true);
});
test('the same list in several languages counts once', () => {
  expect(
    fibres('EN 95% modal 5% elastane\nFR 95% modal 5% élasthanne\nDE 95% Modal 5% Elastan'),
  ).toEqual({ modal: 95, elastane: 5 });
});
test('a language that was misread does not turn the percentages round', () => {
  expect(
    fibres(
      '95% COTTON 5% ELASTANE\n95% BAWELNA 5% ELASTAN\n95% BAUMWOLLE 5% ELASTHAN\n95% COTON 5% ELASTHANNE',
    ),
  ).toEqual({ cotton: 95, elastane: 5 });
});
test('lining and shell are kept apart', () => {
  const p = composition('SHELL: 78% WOOL 22% POLYAMIDE\nLINING: 100% VISCOSE');
  expect(p.map(x => x.name)).toEqual(['shell', 'lining']);
  expect(p.every(x => x.whole)).toBe(true);
});
test('percentages that do not add up are doubted', () => {
  expect(main('78% WOOL 12% POLYAMIDE').whole).toBe(false);
  const m = merge(parseLabel('78% WOOL 12% POLYAMIDE'), null);
  expect(m.unsure).toContain('comp');
  expect(m.notes.join()).toMatch(/add up to 90%/);
});
test('ordinary words are not taken for fibres', () => {
  for (const w of 'machine separately non-chlorine only desired remove promptly instructions authenticity temperature lavage maschinenwasche secadora temperatuur'.split(
    ' ',
  )) {
    expect(fibreOf(w), w).toBeNull();
  }
  expect(fibreOf('POLYESTFR')).toBe('polyester');
  expect(fibreOf('C0TTON')).toBe('cotton');
  expect(composition('1 Non-chlorine bleach\nonly if desired\ndark colors separately')).toEqual([]);
});
test('care in words', () => {
  expect(careOf('MACHINE WASH 30°C\nDO NOT BLEACH\nDO NOT TUMBLE DRY\nWARM IRON').care).toEqual({
    wash: 'machine',
    temp: 30,
    bleach: false,
    tumble: false,
    iron: 2,
  });
  expect(careOf('Nur chemische Reinigung').care?.wash).toBe('dryclean');
  expect(careOf('Lavar a mano').care?.wash).toBe('hand');
  expect(careOf('3% ELASTANO\nLAVAR A MAQUINA 30°C').care?.wash).toBe('machine'); // not "no lavar"
});
test('a Polish label', () => {
  const label = parseLabel(
    'ROZMIAR L\nMATERIAŁ ZEWNĘTRZNY: 100% BAWEŁNA\nPODSZEWKA: 100% POLIESTER\nPRAĆ W PRALCE Z MAX. TEMP. 30°C - PROCES ŁAGODNY\nNIE BIELIĆ\nNIE SUSZYĆ W SUSZARCE BĘBNOWEJ\nPRASOWAĆ W MAX. TEMP. 110°C\nNIE CZYŚCIĆ CHEMICZNIE\nPRAĆ NA LEWEJ STRONIE Z PODOBNYMI KOLORAMI\nSUSZYĆ NA PŁASKO',
  );
  expect(label.parts.map(part => part.name)).toEqual(['shell', 'lining']);
  expect(label).toMatchObject({
    size: 'L',
    care: { wash: 'machine', temp: 30, mild: true, tumble: false, iron: 1, bleach: false },
    missing: [],
    careRules: ['inside-out', 'like-colours', 'dry-flat'],
  });
  expect(careOf('NIE PRAĆ\nCZYSZCZENIE CHEMICZNE').care?.wash).toBe('dryclean');
  expect(careOf('PRAĆ RĘCZNIE\nNIE PRASOWAĆ').care).toMatchObject({ wash: 'hand', iron: 0 });
  // "do not machine wash" says nothing about washing by hand, which is the careful choice
  expect(careOf('NIE PRAĆ W PRALCE\nNIE WYBIELAĆ').care?.wash).toBe('hand');
});
test('numbers of the shops, and sizes', () => {
  expect(codeOf('ZARA 1255/302/800')?.code).toBe('1255/302/800');
  expect(codeOf('NIKE CZ1234-010')?.code).toBe('CZ1234-010');
  expect(codeOf('UNIQLO\n450531', 'Uniqlo')?.code).toBe('450531');
  expect(sizeOf('SIZE M')?.size).toBe('M');
  expect(sizeOf('GRÖSSE 50')?.size).toBe('50');
  expect(validEan('4006381333931')).toBe(true);
  expect(validEan('4006381333932')).toBe(false);
});
test('two readings: agreement settles it, a difference is shown', () => {
  const mine = parseLabel('98% COTTON 2% ELASTANE');
  const said = (pct: number) => ({
    text: null,
    parts: [
      {
        part: 'shell' as const,
        fibres: [
          { fibre: 'cotton', pct },
          { fibre: 'elastane', pct: 100 - pct },
        ],
      },
    ],
    wash: null,
    temp: null,
    bars: null,
    tumble: null,
    iron: null,
    bleach: null,
    size: null,
    code: null,
    brand: null,
  });
  expect(merge(mine, said(98)).unsure).toEqual([]);
  const no = merge(mine, said(93));
  expect(no.unsure).toEqual(['comp']);
  expect(no.notes).toEqual([]);
  expect(no.either.map(e => [e.k, e.options.map(o => o.text)])).toEqual([
    ['comp', ['93% cotton, 7% elastane', '98% cotton, 2% elastane']],
  ]);
  expect(no.either[0].options[1].item.comp).toEqual(mine.parts[0].comp);
  expect(merge(null, null)).toMatchObject({ item: {}, by: 'none' });
});
test('every kind of fact that was read in two ways comes with both readings, ready to take over', () => {
  const m = merge(parseLabel('100% COTTON\nMACHINE WASH 40°C\nSIZE M'), {
    text: null,
    parts: [{ part: 'shell', fibres: [{ fibre: 'merino wool', pct: 100 }] }],
    wash: 'hand',
    temp: 30,
    bars: null,
    tumble: false,
    iron: 'low',
    bleach: false,
    size: 'L',
    code: null,
    brand: null,
  });
  expect(m.either.map(e => [e.k, e.options.map(o => o.text)])).toEqual([
    ['comp', ['100% merino wool', '100% cotton']],
    ['care', ['Hand wash 30 °C', 'Machine wash 40 °C']],
    ['size', ['L', 'M']],
  ]);
  expect(m.either.map(e => Object.keys(e.options[1].item))).toEqual([['comp'], ['care'], ['size']]);
  expect(m.either[1].options[1].item.care).toMatchObject({ wash: 'machine', temp: 40 });
  expect(m.unsure).toEqual(['comp', 'care', 'size']);
});
test('the bars under the tub', () => {
  const read = (o: object) =>
    merge(null, {
      text: null,
      parts: [],
      wash: 'machine',
      temp: 30,
      bars: null,
      tumble: false,
      iron: 'low',
      bleach: false,
      size: null,
      code: null,
      brand: null,
      ...o,
    } as Parameters<typeof merge>[1]).item.care;
  expect(read({ bars: 1 })).toMatchObject({ wash: 'machine', mild: true });
  expect(read({ bars: 0 })).toMatchObject({ wash: 'machine', mild: false });
  expect(read({ bars: 2 })).toMatchObject({ wash: 'wool' });
  expect(read({})!.mild).toBeUndefined();
  expect(read({ tumble: true, dots: 2 })).toMatchObject({ tumble: true, heat: 2 });
  for (const o of [{ tumble: true }, { tumble: true, dots: null }, { dots: 2 }]) {
    expect(read(o)!.heat).toBeUndefined();
  }
  expect(careOf('MACHINE WASH 30°C GENTLE CYCLE').care).toMatchObject({
    wash: 'machine',
    temp: 30,
    mild: true,
  });
  expect(careOf('MACHINE WASH 30°C').care!.mild).toBeUndefined();
});
