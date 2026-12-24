// Measuring the colours of a person in a photo.
import { describe, expect, it } from 'vitest';
import { coloursAt } from '../../../server/modules/style/colours-in-photo.ts';
import { aHead, colourDistance, EYE, HAIR, SKIN, SPOTS } from '../../fixtures/head.ts';

describe('The colours at some spots of a photo', () => {
  it('are measured past shine and pupil', async () => {
    const { skin, hair, eyes } = SPOTS;

    const colours = await coloursAt(await aHead(), { skin, hair, eyes });

    expect(colourDistance(colours.skin!, SKIN)).toBeLessThan(3);
    expect(colourDistance(colours.hair!, HAIR)).toBeLessThan(3);
    expect(colourDistance(colours.eyes!, EYE)).toBeLessThan(8);
  });

  it('are freed from the yellow of a lamp by something white', async () => {
    const photo = await aHead([1, 0.78, 0.45]);

    const asSeen = await coloursAt(photo, { skin: SPOTS.skin });
    const corrected = await coloursAt(photo, SPOTS);

    expect(colourDistance(asSeen.skin!, SKIN)).toBeGreaterThan(12);
    expect(colourDistance(corrected.skin!, SKIN)).toBeLessThan(6);
  });
});
