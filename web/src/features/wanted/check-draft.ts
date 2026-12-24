// What was typed in Check, and what the shop said about it.
import { SLOT_NAMES, slot, TYPES } from '../../../../shared/logic.ts';
import type { GarmentFit, GarmentType, ShopPage, State } from '../../../../shared/types.ts';
import { FIT_SLOTS, listNeighbours, type Sized } from '../../lib/fitcheck/index.ts';

/** Where the measurements come from: the page of a shop, a pasted size chart, or typed numbers. */
export type CheckMode = 'link' | 'chart' | 'numbers';

/** What the shop says about the link: without a type nobody knows what it is yet. */
export interface CheckedPage {
  url: string;
  type?: GarmentType;
  sizes: string[];
  note?: string;
  about?: ShopPage;
}

/** Garment measurements by size. */
export type FitsBySize = Record<string, GarmentFit>;

export interface CheckDraft {
  type: GarmentType;
  mode: CheckMode;
  url: string;
  chart: string;
  sizes: string;
  typedFits: FitsBySize;
  /** What was read for each size, from the page or the chart. */
  readFits: Sized[] | null;
  /** The size being looked at. Null follows the advice. */
  selectedIndex: number | null;
  page: CheckedPage | null;
  name: string;
}

export const TYPE_GROUPS = FIT_SLOTS.map(
  group =>
    [
      SLOT_NAMES[group],
      (Object.keys(TYPES) as GarmentType[]).filter(type => TYPES[type].slot === group),
    ] as const,
);

/** The size this person takes: from the settings, otherwise what most owned pieces are. The same kind of garment counts more. */
export function findUsualSize({ items, settings }: State, type: GarmentType): string | undefined {
  const part = TYPES[type].slot;
  const votes = new Map<string, number>();
  for (const item of items) {
    if (item.size && slot(item) === part) {
      votes.set(item.size, (votes.get(item.size) ?? 0) + (item.type === type ? 3 : 1));
    }
  }
  const [mostOwned] = [...votes].sort(([, votesA], [, votesB]) => votesB - votesA);
  return settings.sizes[type] || settings.sizes[part] || mostOwned?.[0];
}

export const createDraft = (state: State): CheckDraft => ({
  type: 'tee',
  mode: 'link',
  url: '',
  chart: '',
  sizes: listNeighbours(findUsualSize(state, 'tee')).join(', '),
  typedFits: {},
  readFits: null,
  selectedIndex: null,
  page: null,
  name: '',
});

/** Stays while the app is open, so a look at another screen loses nothing. */
let keptDraft: CheckDraft | null = null;

export const getKeptDraft = () => keptDraft;

export function keepDraft(draft: CheckDraft) {
  keptDraft = draft;
  return draft;
}

export function forgetDraft() {
  keptDraft = null;
}
