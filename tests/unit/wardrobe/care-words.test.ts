// "Do not machine wash" must never end up in the machine, whether a shop page or a label says it.
import { describe, expect, it } from 'vitest';
import { careOf } from '../../../server/modules/capture/care-label/label-text.ts';
import { careIn } from '../../../server/modules/wardrobe/care-words.ts';

describe.each([
  ['a shop page', careIn],
  ['a label', (text: string) => careOf(text).care],
])('washing words on %s', (_, read) => {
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
    expect(read(text)?.wash).toBe(wash);
  });
});
