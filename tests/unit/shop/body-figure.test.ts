// The drawing of a person with clothes on, made from measurements.
import { describe, expect, it } from 'vitest';
import type { Item } from '../../../shared/types.ts';
import {
  completeBody,
  drawFigure,
  formatDifference,
  formatLength,
  guessFit,
} from '../../../web/src/lib/figure/index.ts';

const BODY = { height: 180, chest: 98, waist: 82, hip: 99, shoulder: 45, arm: 64, inseam: 81 };

const garment = (id: string, type: Item['type'], hex: string) => ({ id, type, hex }) as Item;

describe('a length', () => {
  it('is shown to the millimetre, or to the quarter inch', () => {
    expect(formatLength(54.32, 'cm')).toBe('54.3 cm');
    expect(formatLength(54.32, 'in')).toBe('21.5 in');
  });

  it('has its sign in front when it is a difference', () => {
    expect(formatDifference(2, 'cm')).toBe('+2 cm');
    expect(formatDifference(-2, 'cm')).toBe('−2 cm');
    expect(formatDifference(0, 'cm')).toBe('0 cm');
  });
});

describe('a body that was only measured in part', () => {
  it('keeps what was measured and gets a value for everything else', () => {
    const body = completeBody({ height: 180, chest: 98 });

    expect(body.height).toBe(180);
    expect(body.chest).toBe(98);
    expect(body.inseam).toBeGreaterThan(60);
  });
});

describe('a garment without measurements', () => {
  it('is given a size that goes round the body', () => {
    const fit = guessFit(garment('tee', 'tee', '#ffffff'), completeBody(BODY));

    expect(fit.chest * 2).toBeGreaterThan(BODY.chest);
    expect(fit.sleeve).toBeLessThan(BODY.arm);
  });
});

describe('the figure', () => {
  it('wears every garment in its own colour', () => {
    const items = [garment('tee', 'tee', '#b5382c'), garment('jeans', 'jeans', '#223a5e')];

    const drawing = drawFigure(items, BODY, { uid: 'figure' });

    expect(drawing).toMatch(/^<svg /);
    expect(drawing).toContain('#b5382c');
    expect(drawing).toContain('#223a5e');
  });
});
