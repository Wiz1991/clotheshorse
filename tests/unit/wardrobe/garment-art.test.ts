// The drawings that stand in for a garment without a photo.
import { describe, expect, it } from 'vitest';
import { TYPES } from '../../../shared/logic.ts';
import type { GarmentType } from '../../../shared/types.ts';
import {
  drawGarmentArt,
  drawWeaveTile,
  lightness as lum,
  shadeColour,
} from '../../../web/src/lib/art/index.ts';

const GARMENT_TYPES = Object.keys(TYPES) as GarmentType[];
const CLOTHS = [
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
const DATA_URL_HEAD = 'data:image/svg+xml,';

/** The markup of a drawing. Takes anything, because anything may have been stored. */
function draw(garment: unknown): string {
  const url = drawGarmentArt(garment as Parameters<typeof drawGarmentArt>[0]);
  expect(url.startsWith(DATA_URL_HEAD)).toBe(true);
  return decodeURIComponent(url.slice(DATA_URL_HEAD.length));
}

const drawEveryTypeInEveryCloth = () =>
  GARMENT_TYPES.flatMap(type =>
    CLOTHS.map(cloth => ({
      label: `${type} in ${cloth}`,
      markup: draw({ type, tex: cloth, color: '#8a6a4a' }),
    })),
  );

const idsIn = (markup: string) => [...markup.matchAll(/ id='([^']+)'/g)].map(match => match[1]);

/** Strict enough to catch what a browser would refuse in an <img>: tags balance, attributes are quoted and not repeated, no stray markup, every reference resolves. */
function problemsIn(markup: string): string[] {
  const problems = [...tagProblems(markup), ...referenceProblems(markup)];
  if (/NaN|undefined|Infinity|null|\[object/.test(markup)) {
    problems.push('a number or word went wrong');
  }
  return [...new Set(problems)];
}

function tagProblems(markup: string): string[] {
  const problems: string[] = [];
  const openTags: string[] = [];
  const TAG = /<(\/?)([A-Za-z]+)((?: [\w:-]+='[^'<>&]*')*)(\/?)>/g;

  const textBetweenTags = markup.replace(TAG, (_tag, closing, name, attributes, selfClosing) => {
    const attributeNames = [...attributes.matchAll(/ ([\w:-]+)='/g)].map(match => match[1]);
    if (new Set(attributeNames).size !== attributeNames.length) {
      problems.push(`repeated attribute in <${name}${attributes}>`);
    }
    if (closing) {
      if (openTags.pop() !== name) {
        problems.push(`</${name}> does not match`);
      }
    } else if (!selfClosing) {
      openTags.push(name);
    }
    return '';
  });

  if (textBetweenTags.trim()) {
    problems.push(`stray text: ${textBetweenTags.slice(0, 60)}`);
  }
  if (openTags.length) {
    problems.push(`never closed: ${openTags}`);
  }
  return problems;
}

function referenceProblems(markup: string): string[] {
  const problems: string[] = [];
  const ids = idsIn(markup);
  const knownIds = new Set(ids);
  if (knownIds.size !== ids.length) {
    problems.push('an id is used twice');
  }
  for (const [, fromUrl, fromHref] of markup.matchAll(/url\(#([^)]+)\)|href='#([^']+)'/g)) {
    const id = fromUrl ?? fromHref;
    if (!knownIds.has(id)) {
      problems.push(`nothing is called ${id}`);
    }
  }
  return problems;
}

/** How light the cloth is under each of the first five stops of light and shade that lie over it. */
function lightnessUnderShading(markup: string, color: string): number[] {
  const clothLightness = lum(shadeColour(color, 0));
  const stops = [...markup.matchAll(/<stop[^>]* stop-color='(#[0-9a-f]{6})([0-9a-f]{2})'/g)];
  return stops.slice(0, 5).map(([, stopColor, alpha]) => {
    const opacity = parseInt(alpha, 16) / 255;
    return clothLightness + (lum(stopColor) - clothLightness) * opacity;
  });
}

describe('a drawing of every type in every cloth', () => {
  it('is valid SVG', () => {
    for (const { label, markup } of drawEveryTypeInEveryCloth()) {
      expect(problemsIn(markup), label).toEqual([]);
    }
  });

  it('has the same canvas', () => {
    for (const { label, markup } of drawEveryTypeInEveryCloth()) {
      expect(markup, label).toContain("viewBox='0 0 400 480'");
    }
  });

  it('is small: 9 KB is the aim, and only the busiest few may pass it', () => {
    const drawings = drawEveryTypeInEveryCloth();

    for (const { label, markup } of drawings) {
      expect(markup.length, label).toBeLessThan(10_500);
    }
    const overTheAim = drawings.filter(({ markup }) => markup.length > 9216);
    expect(overTheAim.length / drawings.length).toBeLessThan(0.05);
  });
});

describe('the shape of a garment', () => {
  it('is different for each type', () => {
    const outlines = GARMENT_TYPES.map(type => {
      const paths = draw({ type, tex: 'twill', color: '#777777' }).match(/ d='[^']+'/g) ?? [];
      return paths.join('');
    });

    expect(new Set(outlines).size).toBe(GARMENT_TYPES.length);
  });

  it.each(['slim', 'straight', 'wide', 'odd'])('can be drawn in the cut "%s"', cut => {
    for (const type of GARMENT_TYPES) {
      expect(problemsIn(draw({ type, cut, color: '#445566' })), type).toEqual([]);
    }
  });

  it.each([
    ['Trench coat', 'coat'],
    ['ankle boots', 'boot'],
    ['sweatshirt', 'hoodie'],
    ['trainers', 'sneaker'],
    ['T-shirt', 'tee'],
    ['dress shirt', 'shirt'],
    ['bootcut jeans', 'jeans'],
    ['swim shorts', 'swimwear'],
    ['???', 'tee'],
  ])('is found for the common name "%s": %s', (commonName, type) => {
    const outlineOf = (name: string) => {
      const [outline] = draw({ type: name, color: '#777777' }).match(/<g id='\w+u'>.*?<\/g>/)!;
      return outline.replace(/id='\w+'/g, '');
    };

    expect(outlineOf(commonName)).toBe(outlineOf(type));
  });
});

describe('clipped and blurred groups', () => {
  // Safari takes the box of the group from its first child, and cuts wide strokes short when that is too small
  const groupsIn = (pattern: RegExp) =>
    GARMENT_TYPES.flatMap(type =>
      [...draw({ type, tex: 'stripe', color: '#446688' }).matchAll(pattern)].map(match => ({
        type,
        firstChild: match[1],
      })),
    );

  it('start with a box as large as the drawing when they are clipped', () => {
    const clipped = groupsIn(/<g clip-path='url\(#\w+y\)'>(<path [^>]*>)/g);

    expect(clipped.length, 'or the pattern has stopped matching').toBeGreaterThan(20);
    for (const { type, firstChild } of clipped) {
      expect(firstChild, type).toBe("<path d='M0 0h400v480H0z' fill='none'/>");
    }
  });

  it('start with a box as large as the garment when they are blurred', () => {
    const blurred = groupsIn(/<g filter='url\(#\w+b\)'>(<[^>]*>)/g);

    expect(blurred.length, 'or the pattern has stopped matching').toBeGreaterThan(10);
    for (const { type, firstChild } of blurred) {
      expect(firstChild, type).toMatch(
        /^<(use href='#\w+u'|path d='M-?\d+ -?\d+H\d+V\d+H-?\d+z') fill='none'/,
      );
    }
  });
});

describe('light and shade', () => {
  it.each(['#ffffff', '#f5f4f0', '#8a8d94', '#26304f', '#1c1d21', '#000000'])(
    'can be seen on cloth of the colour %s',
    color => {
      for (const type of GARMENT_TYPES) {
        const lightness = lightnessUnderShading(draw({ type, color, tex: 'jersey' }), color);

        expect(lightness.length, type).toBe(5);
        expect(Math.max(...lightness) - Math.min(...lightness), type).toBeGreaterThan(0.03);
      }
    },
  );

  it('never fills a garment with pure black, which has no room for shade', () => {
    for (const type of GARMENT_TYPES) {
      const markup = draw({ type, color: '#000000', tex: 'jersey' });

      expect(markup, type).not.toMatch(/<use href='#\w+' fill='#000000'/);
    }
  });
});

describe('whatever was stored', () => {
  const ODD_GARMENTS: unknown[] = [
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

  it.each(ODD_GARMENTS.map(garment => ({ stored: JSON.stringify(garment), garment })))(
    'still draws something for $stored',
    ({ garment }) => {
      const markup = draw(garment);

      expect(problemsIn(markup)).toEqual([]);
      expect(markup.match(/<path /g)!.length).toBeGreaterThan(8);
    },
  );

  it.each(['type', 'color', 'color2', 'tex', 'cut', 'sole', 'accent', 'lace'])(
    'puts no text from the field "%s" into the markup',
    field => {
      const attack = `"/><script>alert('x')</script>`;

      const markup = draw({ type: 'sneaker', color: '#334455', [field]: attack });

      expect(markup).not.toMatch(/script|alert/);
      expect(problemsIn(markup)).toEqual([]);
    },
  );
});

describe('several drawings', () => {
  it('have different ids, so they can sit in one page', () => {
    const ids = GARMENT_TYPES.flatMap(type =>
      ['#112233', '#ddccbb'].flatMap(color => idsIn(draw({ type, color }))),
    );

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('are the same for the same garment', () => {
    const drawCoat = () =>
      drawGarmentArt({ type: 'coat', color: '#556677', tex: 'melange', cut: 'straight' });

    expect(drawCoat()).toBe(drawCoat());
  });
});

describe('shade', () => {
  it('makes a colour darker or lighter', () => {
    expect(shadeColour('#808080', -0.5)).toBe('#404040');
    expect(shadeColour('#000000', 1)).toBe('#ffffff');
  });

  it('gives a colour even for nonsense', () => {
    expect(shadeColour('nonsense', 0)).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('lum', () => {
  it('measures lightness from 0 for black to 1 for white, in long and short notation', () => {
    expect(lum('#ffffff')).toBeCloseTo(1);
    expect(lum('#fff')).toBeCloseTo(1);
    expect(lum('#000')).toBe(0);
  });
});

describe('tile', () => {
  it.each([...CLOTHS, 'unknown'])('makes a weave of its own with the asked id: %s', cloth => {
    const garment = { type: 'shirt', color: '#335577', tex: cloth };

    const pattern = drawWeaveTile(garment as Parameters<typeof drawWeaveTile>[0], 'w1');

    expect(pattern.startsWith("<pattern id='w1'")).toBe(true);
    expect(problemsIn(pattern)).toEqual([]);
  });
});
