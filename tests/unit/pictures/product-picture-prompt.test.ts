import { describe, expect, it } from 'vitest';
import { productPicturePrompt } from '../../../server/modules/pictures/product-picture.prompt.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

describe('the words for a product picture', () => {
  it('never names the colour, because that pulls the picture towards the name', () => {
    const prompt = productPicturePrompt(anItem({ colour: 'Navy' }));

    expect(prompt).not.toMatch(/navy|#2f4a78/i);
  });

  it('says that a check is a check', () => {
    expect(productPicturePrompt(anItem({ pattern: 'check' }))).toContain('checked T-shirt');
  });

  it('shows shoes as a pair and not laid flat', () => {
    const prompt = productPicturePrompt(anItem({ type: 'sneaker' }));

    expect(prompt).toContain('the pair side by side');
    expect(prompt).not.toContain('laid flat');
  });

  it('names the mistakes of an earlier version', () => {
    const prompt = productPicturePrompt(anItem(), { mistakes: ['Lower pockets are missing'] });

    expect(prompt).toContain('take special care of it: Lower pockets are missing.');
  });
});
