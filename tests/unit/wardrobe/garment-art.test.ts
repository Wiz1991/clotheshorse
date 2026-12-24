import { describe, expect, it } from 'vitest';
import { TYPES } from '../../../shared/logic.ts';
import type { GarmentType } from '../../../shared/types.ts';
import { lum, shade, svg, tile } from '../../../web/src/lib/art.ts';

const types = Object.keys(TYPES) as GarmentType[];
const cloths = [
  'jersey',
  'rib',
  'cable',
  'waffle',
  'cord',
  'twill',
  'denim',
  'oxford',
  'knit',
  'melange',
  'fleece',
  'leather',
  'satin',
  'linen',
  'stripe',
  'check',
  'print',
  'colourblock',
];
const HEAD = 'data:image/svg+xml,';
const read = (o: unknown) => {
  const s = svg(o as never);
  expect(s.startsWith(HEAD)).toBe(true);
  return decodeURIComponent(s.slice(HEAD.length));
};
const ids = (xml: string) => [...xml.matchAll(/ id='([^']+)'/g)].map(m => m[1]);

/** Strict enough to catch what a browser would refuse in an <img>: tags balance, attributes are quoted and not repeated, no stray markup, every reference resolves. */
function problems(xml: string): string[] {
  const out: string[] = [];
  const open: string[] = [];
  const rest = xml.replace(
    /<(\/?)([A-Za-z]+)((?: [\w:-]+='[^'<>&]*')*)(\/?)>/g,
    (_, close, name, attrs, self) => {
      const names = [...attrs.matchAll(/ ([\w:-]+)='/g)].map(m => m[1]);
      if (new Set(names).size !== names.length) {
        out.push(`repeated attribute in <${name}${attrs}>`);
      }
      if (close) {
        if (open.pop() !== name) {
          out.push(`</${name}> does not match`);
        }
      } else if (!self) {
        open.push(name);
      }
      return '';
    },
  );
  if (rest.trim()) {
    out.push(`stray text: ${rest.slice(0, 60)}`);
  }
  if (open.length) {
    out.push(`never closed: ${open}`);
  }
  const known = new Set(ids(xml));
  if (known.size !== ids(xml).length) {
    out.push('an id is used twice');
  }
  for (const [, a, b] of xml.matchAll(/url\(#([^)]+)\)|href='#([^']+)'/g)) {
    if (!known.has(a ?? b)) {
      out.push(`nothing is called ${a ?? b}`);
    }
  }
  if (/NaN|undefined|Infinity|null|\[object/.test(xml)) {
    out.push('a number or word went wrong');
  }
  return [...new Set(out)];
}

describe('garment drawings', () => {
  it('draws every type in every cloth as valid, small SVG', () => {
    const sizes: number[] = [];
    for (const type of types) {
      for (const tex of cloths) {
        const xml = read({ type, tex, color: '#8a6a4a' });
        expect(problems(xml), `${type} in ${tex}`).toEqual([]);
        expect(xml, `${type} in ${tex}`).toContain("viewBox='0 0 400 480'");
        expect(xml.length, `${type} in ${tex}`).toBeLessThan(10_500);
        sizes.push(xml.length);
      }
    }
    expect(sizes.filter(n => n > 9216).length / sizes.length).toBeLessThan(0.05); // the aim is 9 KB; only the busiest few may pass it
  });

  it('gives clipped and blurred groups a box as large as the garment, or Safari cuts their wide strokes short', () => {
    let bands = 0;
    let wide = 0;
    for (const type of types) {
      const xml = read({ type, tex: 'stripe', color: '#446688' });
      for (const [, inside] of xml.matchAll(/<g clip-path='url\(#\w+y\)'>(<path [^>]*>)/g)) {
        bands++;
        expect(inside, type).toBe("<path d='M0 0h400v480H0z' fill='none'/>");
      }
      for (const [, inside] of xml.matchAll(/<g filter='url\(#\w+b\)'>(<[^>]*>)/g)) {
        wide++;
        expect(inside, type).toMatch(
          /^<(use href='#\w+u'|path d='M-?\d+ -?\d+H\d+V\d+H-?\d+z') fill='none'/,
        );
      }
    }
    expect(bands).toBeGreaterThan(20);
    expect(wide).toBeGreaterThan(10); // or the patterns above have stopped matching
  });

  it('gives each type its own drawing', () => {
    const shapes = types.map(type =>
      (read({ type, tex: 'twill', color: '#777777' }).match(/ d='[^']+'/g) ?? []).join(''),
    );
    expect(new Set(shapes).size).toBe(types.length);
  });

  it('draws every cut', () => {
    for (const type of types) {
      for (const cut of ['slim', 'straight', 'wide', 'odd']) {
        expect(problems(read({ type, cut, color: '#445566' })), `${type} ${cut}`).toEqual([]);
      }
    }
  });

  it('keeps light and shade in white, mid, dark and black cloth', () => {
    for (const type of types) {
      for (const color of ['#ffffff', '#f5f4f0', '#8a8d94', '#26304f', '#1c1d21', '#000000']) {
        const xml = read({ type, color, tex: 'jersey' });
        const stops = [
          ...xml.matchAll(/<stop[^>]* stop-color='(#[0-9a-f]{6})([0-9a-f]{2})'/g),
        ].slice(0, 5);
        const base = lum(shade(color, 0));
        const at = stops.map(([, c, a]) => base + ((lum(c) - base) * parseInt(a, 16)) / 255);
        expect(stops.length, type).toBe(5);
        expect(Math.max(...at) - Math.min(...at), `${type} ${color}`).toBeGreaterThan(0.03);
        if (color === '#000000') {
          expect(xml).not.toMatch(/<use href='#\w+' fill='#000000'/); // pure black has no room for shade
        }
      }
    }
  });

  it('never throws and never comes back empty, whatever was stored', () => {
    const odd: unknown[] = [
      undefined,
      null,
      {},
      { type: 'spacesuit' },
      { type: 'constructor' },
      { type: 'tee', tex: 'toString', color: 'red' },
      { type: 'tee', color: '' },
      { type: 'tee', color: null, tex: null },
      { type: 7, color: 12, tex: {} },
      { type: 'tee', color: '#abc' },
      { type: 'tee', color: '#aabbccdd' },
      { type: 'tee', color: 'rgb(12, 200, 30)' },
      { type: 'tee', color: 'hsl(1 2% 3%)' },
      { type: 'sneaker', color: '#fff', sole: 'x', accent: '?', lace: [] },
      { type: 'scarf', color: '#456', color2: 'nope', tex: 'check' },
    ];
    for (const o of odd) {
      const xml = read(o);
      expect(problems(xml), JSON.stringify(o)).toEqual([]);
      expect(xml.match(/<path /g)!.length).toBeGreaterThan(8);
    }
  });

  it('puts no stored text into the markup', () => {
    const bad = `"/><script>alert('x')</script>`;
    for (const key of ['type', 'color', 'color2', 'tex', 'cut', 'sole', 'accent', 'lace']) {
      const xml = read({ type: 'sneaker', color: '#334455', [key]: bad });
      expect(xml).not.toMatch(/script|alert/);
      expect(problems(xml), key).toEqual([]);
    }
  });

  it('understands common names for types it does not have', () => {
    const outline = (type: string) =>
      read({ type, color: '#777777' })
        .match(/<g id='\w+u'>.*?<\/g>/)![0]
        .replace(/id='\w+'/g, '');
    for (const [said, type] of [
      ['Trench coat', 'coat'],
      ['ankle boots', 'boot'],
      ['sweatshirt', 'hoodie'],
      ['trainers', 'sneaker'],
      ['T-shirt', 'tee'],
      ['dress shirt', 'shirt'],
      ['bootcut jeans', 'jeans'],
      ['swim shorts', 'swimwear'],
      ['???', 'tee'],
    ]) {
      expect(outline(said), said).toBe(outline(type));
    }
  });

  it('uses ids that differ between drawings, so several can sit in one page', () => {
    const all = types.flatMap(type =>
      ['#112233', '#ddccbb'].flatMap(color => ids(read({ type, color }))),
    );
    expect(new Set(all).size).toBe(all.length);
  });

  it('gives the same drawing for the same garment', () =>
    expect(svg({ type: 'coat', color: '#556677', tex: 'melange', cut: 'straight' })).toBe(
      svg({ type: 'coat', color: '#556677', tex: 'melange', cut: 'straight' }),
    ));
});

describe('helpers', () => {
  it('shades and measures colours', () => {
    expect(shade('#808080', -0.5)).toBe('#404040');
    expect(shade('#000000', 1)).toBe('#ffffff');
    expect(shade('nonsense', 0)).toMatch(/^#[0-9a-f]{6}$/);
    expect(lum('#ffffff')).toBeCloseTo(1);
    expect(lum('#000')).toBe(0);
    expect(lum('#fff')).toBeCloseTo(1);
  });
  it('makes a standalone weave with the asked id', () => {
    for (const tex of [...cloths, 'unknown']) {
      const p = tile({ type: 'shirt', color: '#335577', tex } as never, 'w1');
      expect(p.startsWith("<pattern id='w1'"), tex).toBe(true);
      expect(problems(p), tex).toEqual([]);
    }
  });
});
