// What stands on the wall: where somebody is, what they wear or could wear, and what has to be washed for it.
import { dryWhen, type Outfit, pieces, slot, wday } from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';
import { findChosenTab, findCurrentKey, listStyleTabs } from '../../components/stage/style-tabs.ts';
import { findCurrentTrip } from '../planning/current-trip.ts';
import { findHomeOutfit } from '../today/home-outfit.ts';
import { explainNothing } from '../today/nothing-to-wear.ts';
import { listToPutAway } from '../today/use-sorting.ts';
import type { CurrentSuggestion } from '../today/use-suggestion.ts';

type FindItem = (id: string) => Item | undefined;

/** One of four: away, wearing something, the clothes for at home, or an outfit to put on. */
type Mode = 'away' | 'wearing' | 'home' | 'choosing';

function chooseMode(isAway: boolean, isWearing: boolean, tabKey: string): Mode {
  if (isAway) {
    return 'away';
  }
  if (isWearing) {
    return 'wearing';
  }
  return tabKey === 'home' ? 'home' : 'choosing';
}

const isItem = (item: Item | undefined): item is Item => !!item;

/** The outings of today that matter now. */
function findOutings(state: State) {
  const today = state.day.filter(outing => wday(outing.at) === wday(state.now));
  return {
    today,
    current: today.findLast(outing => !outing.end && !outing.home),
    toPutAway: today.findLast(
      outing => outing.end && !outing.home && listToPutAway(outing, state.day).length,
    ),
  };
}

export function describeWall(state: State, suggestion: CurrentSuggestion, findItem: FindItem) {
  const outings = findOutings(state);
  const { current } = outings;
  const trip = current ? null : findCurrentTrip(state);
  const home = findHomeOutfit(state);
  const tabs = listStyleTabs(state, suggestion, current);
  const tab = findChosenTab(state, suggestion, tabs, current);
  const nowKey = findCurrentKey(state, current);
  const mode = chooseMode(!!trip, !!current && tab.key === nowKey, tab.key);

  const suggested = mode === 'choosing' ? suggestion.outfit : null;
  const listItems = () => {
    if (mode === 'wearing') {
      return current!.ids.map(findItem).filter(isItem);
    }
    if (mode === 'home') {
      return home.items;
    }
    return suggested ? pieces(suggested) : [];
  };
  const items = listItems();
  const outfit: Outfit = Object.fromEntries(items.map(item => [slot(item), item]));

  const obstacle =
    mode === 'choosing' && !suggested
      ? explainNothing(state, suggestion, at => dryWhen(at, state.now))
      : null;
  const needsWash = suggested
    ? suggestion.needs.some(item => item.status === 'basket')
    : !!obstacle?.toWash?.length;
  /** Of the clothes for at home: this one is not being worn. */
  const isOffAtHome = (item: Item) =>
    !current && (!home.on?.ids.includes(item.id) || !!home.on.did[item.id]);
  return {
    mode,
    outings,
    trip,
    home,
    tabs,
    tab,
    nowKey,
    suggested,
    items,
    outfit,
    obstacle,
    needsWash,
    isOffAtHome,
  };
}
export type WallView = ReturnType<typeof describeWall>;
