import { describe, expect, it } from 'vitest';
import { productPicturePrompt } from '../../../server/modules/pictures/product-picture.prompt.ts';
import type { Item } from '../../../shared/types.ts';

const aShirt = (changes: Partial<Item> = {}) =>
  ({ type: 'tee', hex: '#2f4a78', pattern: 'plain', tags: [], comp: [], ...changes }) as Item;

describe('the words for a product picture', () => {
  it('never names the colour, because that pulls the picture towards the name', () => {
    const prompt = productPicturePrompt(aShirt({ colour: 'Navy' }));

    expect(prompt).not.toMatch(/navy|#2f4a78/i);
  });

  it('says that a check is a check', () => {
    expect(productPicturePrompt(aShirt({ pattern: 'check' }))).toContain('checked T-shirt');
  });

  it('shows shoes as a pair and not laid flat', () => {
    const prompt = productPicturePrompt(aShirt({ type: 'sneaker' }));

    expect(prompt).toContain('the pair side by side');
    expect(prompt).not.toContain('laid flat');
  });

  it('names the mistakes of an earlier version', () => {
    const prompt = productPicturePrompt(aShirt(), { mistakes: ['Lower pockets are missing'] });

    expect(prompt).toContain('take special care of it: Lower pockets are missing.');
  });
});
