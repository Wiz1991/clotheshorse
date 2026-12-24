import { washTasks } from '../../../shared/logic.ts';
import type { State } from '../../../shared/types.ts';
import type { IconName } from '../components/ui/Icon.tsx';

export interface Tab {
  name: 'today' | 'wardrobe' | 'laundry' | 'plan';
  title: string;
  icon: IconName;
}

export const TABS: Tab[] = [
  { name: 'today', title: 'Today', icon: 'today' },
  { name: 'wardrobe', title: 'Wardrobe', icon: 'wardrobe' },
  { name: 'laundry', title: 'Laundry', icon: 'laundry' },
  { name: 'plan', title: 'Plan', icon: 'plan' },
];

/** The tab that stays marked on a screen that has none of its own. */
const PARENT_TABS: Record<string, Tab['name']> = {
  item: 'wardrobe',
  add: 'wardrobe',
  trip: 'plan',
};

export const isTabOf = (tab: Tab, screen: string) => (PARENT_TABS[screen] ?? screen) === tab.name;

const DUE_SOON = 1.5 * 24 * 60 * 60_000;

/** What the dot beside a tab says. Undefined: no dot. */
export function describeTabNews(tab: Tab, state: State) {
  if (tab.name === 'laundry') {
    const due = washTasks(state).filter(task => task.by < state.now + DUE_SOON).length;
    return due > 0 ? `${due} due` : undefined;
  }
  if (tab.name === 'wardrobe') {
    const toReview = state.drafts.filter(draft => draft.state !== 'working').length;
    return toReview > 0 ? `${toReview} to review` : undefined;
  }
  return undefined;
}
