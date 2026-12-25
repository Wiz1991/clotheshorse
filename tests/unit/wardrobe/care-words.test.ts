// "Do not machine wash" must never end up in the machine, whatever a shop page says.
import { describe, expect, it } from 'vitest';
import { careIn } from '../../../server/modules/wardrobe/care-words.ts';

describe('washing words on a shop page', () => {
  it.each([
    ['Do not machine wash', 'hand'],
    ['Do not machine wash. Max 30°', 'hand'],
    ['Do not machine wash. Hand wash only', 'hand'],
    ['Do not machine wash. Dry clean', 'dryclean'],
    ['Ne pas laver en machine', 'hand'],
    ['No lavar a máquina', 'hand'],
    ['3% elastano lavar a maquina 30°', 'machine'],
    ['Do not machine wash above 40°', 'machine'],
    ['Machine wash at 30°. Do not tumble dry', 'machine'],
  ])('%s', (text, wash) => {
    expect(careIn(text)?.wash).toBe(wash);
  });
});
