import type { Item } from '../../../../shared/types.ts';

/** A test for what was typed, or nothing when nothing was. */
export function createSearch(query: string): ((item: Item) => boolean) | null {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) {
    return null;
  }
  return item => {
    const text = `${item.name} ${item.colour} ${item.brand} ${item.type}`.toLowerCase();
    return words.every(word => text.includes(word));
  };
}
