// The checks a picture goes through before it is sent, and what the review asks about.
import { describe, expect, it } from 'vitest';
import type { Draft, Item } from '../../../shared/types.ts';
import { listDoubts } from '../../../web/src/features/add/drafts/draft-doubts.ts';
import { findTwin } from '../../../web/src/features/add/drafts/find-twin.ts';
import {
  isMaterialKnown,
  listKnownFacts,
} from '../../../web/src/features/add/drafts/known-facts.ts';
import { isComplete } from '../../../web/src/features/add/drafts/save-rules.ts';
import { checkPhoto, findAdvice, type Px } from '../../../web/src/lib/photo/index.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

interface PhotoOptions {
  /** red, green and blue of the garment */
  cloth?: number[];
  /** how light the sheet is that it lies on */
  sheet?: number;
  /** where the garment lies: left, top, right, bottom */
  box?: number[];
  /** 1 is good light, 0 is black */
  light?: number;
  /** how many pixels to each side are mixed into one */
  blur?: number;
}

/** A garment with ribs on a plain sheet, 600 by 800. */
function photo({
  cloth = [42, 52, 84],
  sheet = 205,
  box = [150, 160, 450, 640],
  light = 1,
  blur = 0,
}: PhotoOptions = {}): Px {
  const width = 600;
  const height = 800;
  const data = new Uint8ClampedArray(width * height * 4);
  const [left, top, right, bottom] = box;
  const nextNoise = noiseFrom(7);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isGarment = x >= left && x < right && y >= top && y < bottom;
      const noise = nextNoise() * 5;
      const pixel = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const colour = isGarment ? cloth[channel] + ribAt(x) : sheet - channel * 3;
        data[pixel + channel] = (colour + noise) * light;
      }
      data[pixel + 3] = 255;
    }
  }
  if (blur) {
    blurInPlace(data, width, blur);
  }
  return { data, width, height };
}

const ribAt = (x: number) => (x % 8 < 4 ? 14 : -10);

/** Numbers from -0.5 to 0.5 that look random and are the same for the same seed. */
function noiseFrom(seed: number) {
  let current = seed;
  return () => {
    current = (current * 16807) % 2147483647;
    return current / 2147483647 - 0.5;
  };
}

/** Mixes each pixel with its neighbours in the row and then in the column, twice. */
function blurInPlace(data: Uint8ClampedArray, width: number, radius: number) {
  const toNextPixel = 4;
  const toNextRow = width * 4;
  for (const step of [toNextPixel, toNextRow, toNextPixel, toNextRow]) {
    const before = data.slice();
    for (let index = 0; index < data.length; index++) {
      const isAlpha = index % 4 === 3;
      if (!isAlpha) {
        data[index] = averageAround(before, index, step, radius);
      }
    }
  }
}

function averageAround(data: Uint8ClampedArray, index: number, step: number, radius: number) {
  let sum = 0;
  let count = 0;
  for (let distance = -radius; distance <= radius; distance++) {
    const neighbour = index + distance * step;
    if (neighbour >= 0 && neighbour < data.length) {
      sum += data[neighbour];
      count++;
    }
  }
  return sum / count;
}

const checkFront = (options?: PhotoOptions) =>
  checkPhoto(photo(options), 'front', { w: 3000, h: 4000 });
const failedChecks = (options?: PhotoOptions) =>
  checkFront(options)
    .results.filter(result => result.state !== 'ok')
    .map(result => result.id);

describe('the check of a photo', () => {
  it('lets a good picture of dark cloth pass, without advice', () => {
    expect(failedChecks()).toEqual([]);
    expect(findAdvice(checkFront())).toBeUndefined();
  });

  it('lets a good picture of pale cloth pass', () => {
    expect(failedChecks({ cloth: [215, 205, 180], sheet: 120 })).toEqual([]);
  });

  it.each([
    { fault: 'blurred', check: 'sharp', options: { blur: 7 } },
    { fault: 'too dark', check: 'light', options: { light: 0.12 } },
    { fault: 'cut off', check: 'frame', options: { box: [-10, 160, 330, 640] } },
  ])('refuses a picture that is $fault, and says what to do', ({ check, options }) => {
    const checked = checkFront(options);

    expect(failedChecks(options)).toContain(check);
    expect(checked.ok).toBe(false);
    expect(findAdvice(checked)?.tip).toBeTruthy();
  });

  it('measures the colour of the garment, not of the sheet', () => {
    const { colour } = checkFront();

    const [red, green, blue] = [1, 3, 5].map(start => parseInt(colour.slice(start, start + 2), 16));
    expect(blue).toBeGreaterThan(red + 20);
    expect(red).toBeLessThan(80);
    expect(green).toBeLessThan(90);
  });
});

const aDraft = (details: Partial<Draft> = {}): Draft => ({
  id: 'draft',
  from: 'photos',
  state: 'ready',
  item: {},
  unsure: [],
  created: 1,
  ...details,
});

describe('what the review asks about', () => {
  const draft = aDraft({
    unsure: ['colour'],
    item: { colour: 'Navy', src: { colour: 'guess' } },
  });
  const answered: Partial<Item> = {
    type: 'tee',
    name: 'Navy T-shirt',
    colour: 'Navy',
    src: { colour: 'you', type: 'you' },
  };

  it('is always the type and the name, and what was not certain', () => {
    expect(listDoubts(draft, draft.item)).toEqual(['type', 'name', 'colour']);
    expect(isComplete(draft, draft.item)).toBe(false);
  });

  it('is nothing once the person has answered', () => {
    expect(listDoubts(draft, answered)).toEqual([]);
    expect(isComplete(draft, answered)).toBe(true);
  });

  it('is not finished while the draft is still being worked on', () => {
    expect(isComplete({ ...draft, state: 'working' }, answered)).toBe(false);
  });
});

describe('fibre content', () => {
  const comp = [{ fibre: 'cotton', pct: 100 }];

  it.each(['label', 'shop', 'order', 'you'] as const)('is known from: %s', source => {
    expect(isMaterialKnown({ comp, src: { comp: source } })).toBe(true);
  });

  it.each(['photo', 'guess'] as const)('is not known from: %s', source => {
    expect(isMaterialKnown({ comp, src: { comp: source } })).toBe(false);
  });

  it('is not known when nobody can say where it came from', () => {
    expect(isMaterialKnown({ comp, src: {} })).toBe(false);
  });

  it('is shown as settled with where it was read', () => {
    expect(listKnownFacts({ comp, src: { comp: 'label' } }, [])).toEqual([
      { from: 'From the label', what: '100% cotton' },
    ]);
  });

  it('is never shown as settled when it was guessed', () => {
    const guessed: Partial<Item> = {
      comp,
      colour: 'Navy',
      src: { comp: 'guess', colour: 'photo' },
    };

    expect(JSON.stringify(listKnownFacts(guessed, []))).not.toContain('cotton');
  });
});

describe('a garment that may already be in the wardrobe', () => {
  const whiteTee = anItem({
    type: 'tee',
    name: 'White T-shirt',
    brand: 'Cos',
    colour: 'White',
    hex: '#e8e6e1',
    comp: [],
  });
  const newWhiteTee: Partial<Item> = {
    type: 'tee',
    name: 'Tee',
    hex: '#efeee9',
    colour: 'White',
    src: {},
  };

  it('is perhaps the same when it looks alike', () => {
    expect(findTwin(newWhiteTee, [whiteTee])).toMatchObject({ sure: false });
  });

  it('is surely the same with the same name and brand, however they are written', () => {
    const sameName = { ...newWhiteTee, name: 'white t-shirt', brand: 'COS' };

    expect(findTwin(sameName, [whiteTee])).toMatchObject({ sure: true });
  });

  it('is surely the same with the same article number, even if it looks different', () => {
    const scanned: Partial<Item> = { type: 'knit', code: '450-531', hex: '#000000' };

    expect(findTwin(scanned, [{ ...whiteTee, code: '450531' }])).toMatchObject({ sure: true });
  });

  it('is another one in another colour', () => {
    expect(findTwin({ ...newWhiteTee, hex: '#20304f' }, [whiteTee])).toBeNull();
  });

  it('is another one from another brand', () => {
    expect(findTwin({ ...newWhiteTee, brand: 'Arket' }, [whiteTee])).toBeNull();
  });

  it('is not compared with the sample clothes', () => {
    expect(findTwin(newWhiteTee, [{ ...whiteTee, sample: true }])).toBeNull();
  });
});
