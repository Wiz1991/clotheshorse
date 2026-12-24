// The colour of the clothes in a try-on, measured against the picture of each garment.
import { describe, expect, test } from 'vitest';
import {
  checkWornColours,
  clothColour,
  inPlainSight,
} from '../../../server/modules/pictures/worn-colour.ts';
import type { Item } from '../../../shared/types.ts';
import { figure, shirt } from '../../fakes/drawn.ts';

const NAVY = '#2f4a78';
const RED = '#a8322f';
const piece = (type: string) => ({ id: type, name: type, type }) as Item;

describe('the colour of the clothes in a try-on', () => {
  test('passes when the garment kept its colour', async () => {
    const before = await figure({ top: '#c9c4ba' });
    const after = await figure({ top: NAVY });
    const navyShirt = { name: 'shirt', picture: await shirt({ fill: NAVY }) };

    const check = await checkWornColours(before, after, [navyShirt]);

    expect(check).toEqual({ name: 'Colour', ok: true });
  });

  test('names the garment that came out in another colour', async () => {
    const before = await figure({ top: '#c9c4ba' });
    const after = await figure({ top: NAVY });
    const redShirt = { name: 'shirt', picture: await shirt({ fill: RED }) };

    const check = await checkWornColours(before, after, [redShirt]);

    expect(check).toEqual({ name: 'Colour', ok: false, note: 'The colour of the shirt is off.' });
  });

  test('allows the darker light of a room', async () => {
    const before = await figure({ top: '#c9c4ba' });
    const after = await figure({ top: '#22375c' });
    const navyShirt = { name: 'shirt', picture: await shirt({ fill: NAVY }) };

    const check = await checkWornColours(before, after, [navyShirt]);

    expect(check?.ok).toBe(true);
  });

  test('tells black from white, which differ in lightness only', async () => {
    const before = await figure({ top: RED });
    const after = await figure({ top: '#f4f4f2' });
    const blackShirt = { name: 'shirt', picture: await shirt({ fill: '#1b1b1c' }) };

    const check = await checkWornColours(before, after, [blackShirt]);

    expect(check?.ok).toBe(false);
  });

  test('says nothing when the picture did not change', async () => {
    const photo = await figure();
    const navyShirt = { name: 'shirt', picture: await shirt({ fill: NAVY }) };

    const check = await checkWornColours(photo, photo, [navyShirt]);

    expect(check).toBeNull();
  });

  test('takes the colour that covers most of a garment', async () => {
    const [lightness, , blueness] = (await clothColour(await shirt({ fill: NAVY })))!;

    expect(lightness).toBeLessThan(40);
    expect(blueness).toBeLessThan(-15);
  });
});

describe('which garments are measured', () => {
  test('the outermost layer and the bottom', () => {
    const outfit = ['tee', 'jeans', 'knit', 'trainers'].map(piece);

    const measured = inPlainSight(outfit).map(item => item.type);

    expect(measured).toEqual(['knit', 'jeans']);
  });

  test('no bottom under a coat, which may hide it', () => {
    const outfit = ['tee', 'jeans', 'coat'].map(piece);

    const measured = inPlainSight(outfit).map(item => item.type);

    expect(measured).toEqual(['coat']);
  });
});
