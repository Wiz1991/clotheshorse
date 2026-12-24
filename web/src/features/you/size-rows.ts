import { SLOT_NAMES, slot, TYPES } from '../../../../shared/logic.ts';
import type { GarmentType, Item, State } from '../../../../shared/types.ts';

export interface SizeRow {
  /** A part of the wardrobe or a kind of garment: the key in `settings.sizes`. */
  key: string;
  label: string;
  /** The size of most pieces owned. */
  usual?: string;
}

const PARTS = ['top', 'mid', 'outer', 'full', 'bottom', 'shoes'] as const;

/** What most of the owned pieces are, leaving out guesses. */
function findCommonSize(items: Item[]): string | undefined {
  const counts = new Map<string, number>();
  for (const { size, src } of items) {
    if (size && src.size !== 'guess') {
      counts.set(size, (counts.get(size) ?? 0) + 1);
    }
  }
  const [common] = [...counts].sort(([, countA], [, countB]) => countB - countA);
  return common?.[0];
}

/** The kinds that are sized differently from the rest of their part, like jeans. */
function listOddKinds(items: Item[], common: string | undefined): SizeRow[] {
  return [...new Set(items.map(item => item.type))]
    .map(type => ({
      key: type,
      label: TYPES[type].label,
      usual: findCommonSize(items.filter(item => item.type === type)),
    }))
    .filter(row => row.usual && row.usual !== common);
}

/** One size for each part of the wardrobe, and one for each kind that has its own. */
export function listSizeRows({ items, settings }: State): SizeRow[] {
  const rows: SizeRow[] = [];
  for (const part of PARTS) {
    const owned = items.filter(item => slot(item) === part);
    const hasNoDresses = !owned.length && !settings.sizes.full && settings.dept === 'men';
    if (part === 'full' && hasNoDresses) {
      continue;
    }
    const usual = findCommonSize(owned);
    rows.push({ key: part, label: SLOT_NAMES[part], usual }, ...listOddKinds(owned, usual));
  }
  for (const key of Object.keys(settings.sizes)) {
    if (key in TYPES && !rows.some(row => row.key === key)) {
      rows.push({ key, label: TYPES[key as GarmentType].label });
    }
  }
  return rows;
}
