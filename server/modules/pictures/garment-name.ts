// What a garment is called in an instruction to a picture model: "navy striped shirt".
import { kindOf } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { plainText } from './plain-text.ts';

export const PATTERN: Record<Item['pattern'], string> = {
  plain: '',
  stripe: 'striped ',
  check: 'checked ',
  print: 'printed ',
  colourblock: 'colour-block ',
};

export function garmentName(item: Partial<Item> & Pick<Item, 'type'>): string {
  const colour = plainText(item.colour ?? '', 30).toLowerCase();
  const pattern = PATTERN[item.pattern ?? 'plain'] ?? '';
  return `${colour} ${pattern}${kindOf(item as Item)}`.trim();
}
