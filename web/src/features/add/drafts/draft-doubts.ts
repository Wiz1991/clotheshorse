// What is still in doubt about something that is not in the wardrobe yet.
import type { Draft, Item, Source } from '../../../../../shared/types.ts';

/** Asked first, in this order. */
const FIRST_ASKED = ['type', 'name', 'colour', 'brand', 'size'];

/** Fields that go by another word on the screen. */
const FIELD_WORDS: Record<string, string> = { comp: 'material', fit: 'measurements' };

export function hasValue(item: Partial<Item>, field: string) {
  const value = (item as Record<string, unknown>)[field];
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  return value !== undefined && value !== null && value !== '';
}

const getSource = (item: Partial<Item>, field: string) =>
  (item.src as Record<string, Source> | undefined)?.[field];

/** Fields to ask about: what the server doubts and nobody has answered, plus a type and a name, which nothing can do without. */
export function listDoubts(draft: Draft, item: Partial<Item>): string[] {
  const doubts = draft.unsure.filter(
    field => getSource(item, field) !== 'you' || !hasValue(item, field),
  );
  for (const field of ['name', 'type']) {
    if (!hasValue(item, field) && !doubts.includes(field)) {
      doubts.unshift(field);
    }
  }
  const rank = (field: string) => FIRST_ASKED.indexOf(field) + 1 || 9;
  return [...new Set(doubts)].sort((a, b) => rank(a) - rank(b));
}

/** "Check size, brand", or "Check details" when it would be a long list. */
export function describeDoubts(fields: string[]) {
  if (fields.length > 2) {
    return 'Check details';
  }
  return fields.length
    ? `Check ${fields.map(field => FIELD_WORDS[field] ?? field).join(', ')}`
    : '';
}
