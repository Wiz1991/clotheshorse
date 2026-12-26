// Which way a page goes when another takes its place. A page further in comes from the right and leaves to the right again; the four tabs lie beside each other and only fade.
import { type Route, readRoute } from '../lib/route.ts';

export type TurnKind = 'push' | 'pop' | 'fade';

const TABS = ['today', 'wardrobe', 'laundry', 'plan'];
const MACHINE_PAGES = ['settings', 'machine', 'dryer'];
const ABOUT_PAGES = ['size', 'style', 'photos'];
/** The page a way back leads to. */
const PARENTS: Record<string, string> = {
  item: 'wardrobe',
  add: 'wardrobe',
  trip: 'plan',
  laundry: 'laundry',
  you: 'today',
};
/** The tablet on the wall and the first start stand alone. */
const ALONE = ['wall', 'welcome', 'tablet'];

/** How many pages lie under it. */
function countDepth({ name, id, part }: Route) {
  switch (name) {
    case 'laundry':
      return MACHINE_PAGES.includes(id) ? 1 : 0;
    case 'you':
      // the settings are on the first page
      return ABOUT_PAGES.includes(id) ? 2 : 1;
    case 'add':
      return id ? 2 : 1;
    case 'item':
      return part === 'edit' ? 2 : 1;
    default:
      return TABS.includes(name) ? 0 : 1;
  }
}

const isSameAddress = (one: Route, other: Route) =>
  one.name === other.name && one.id === other.id && one.part === other.part;

interface PageChange {
  from: string;
  to: string;
  /** The page before the one on the screen. */
  before?: string;
  /** Lists and what they open stand beside each other. */
  isWide: boolean;
}

/** The same page with something else open in it, or a list with what it opens beside it. */
function staysInPlace(old: Route, next: Route, isWide: boolean) {
  if (isSameAddress(old, next) || [old.name, next.name].some(name => ALONE.includes(name))) {
    return true;
  }
  if (old.name !== next.name) {
    return false;
  }
  const isSettings = next.name === 'you' && countDepth(next) === 1;
  const isSameThing = countDepth(next) === 0 || isSettings || (isWide && old.id === next.id);
  const isBesideList = isWide && ['you', 'add'].includes(next.name);
  return isBesideList || (isSameThing && countDepth(old) === countDepth(next));
}

/** Undefined: the page stays, and only something in it changes. */
export function chooseTurn({ from, to, before, isWide }: PageChange): TurnKind | undefined {
  const [old, next] = [readRoute(from), readRoute(to)];
  if (staysInPlace(old, next, isWide)) {
    return undefined;
  }
  const [oldDepth, depth] = [countDepth(old), countDepth(next)];
  const areTabs = oldDepth === 0 && depth === 0;
  if (isWide || areTabs) {
    return 'fade';
  }
  const isBack = before !== undefined && isSameAddress(readRoute(before), next);
  if (depth >= oldDepth) {
    return isBack && depth === oldDepth ? 'pop' : 'push';
  }
  return isBack || depth > 0 || PARENTS[old.name] === next.name ? 'pop' : 'fade';
}
