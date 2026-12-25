import { useMemo, useState } from 'react';
import { dryWhen, type Outfit, pieces, slot, wday } from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { type State } from '../../../../shared/types.ts';
import { findChosenTab, findCurrentKey, listStyleTabs } from '../../components/stage/style-tabs.ts';
import { useApp } from '../../lib/store.tsx';
import { findCurrentTrip } from '../planning/current-trip.ts';
import { findHomeOutfit } from '../today/home-outfit.ts';
import { explainNothing } from '../today/nothing-to-wear.ts';
import { askAgain, showWhatIsOn } from '../today/suggestion-session.ts';
import { listToPutAway } from '../today/use-sorting.ts';
import {
  type CurrentSuggestion,
  passOver,
  showAnotherOutfit,
  swapPiece,
  useSuggestion,
} from '../today/use-suggestion.ts';
import { useMinute } from './use-minute.ts';

// What stands on the wall: where somebody is, what they wear or could wear, and what has to be washed for it.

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

function describeWall(state: State, suggestion: CurrentSuggestion, findItem: FindItem) {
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

/** What stands in the place of the outfit. `home` is a dialog over it. */
type OpenPanel =
  | { kind: 'swap'; slot: Slot }
  | { kind: 'home-piece'; item?: Item }
  | { kind: 'coming-home'; outingId: string }
  | { kind: 'laundry' | 'home' | 'tablet' }
  | null;

/** Everything the parts of the wall share: the state with a clock of its own, what is on it, and what is open. */
export function useWall() {
  const { s: saved, act, say, byId, offline: isOffline } = useApp();
  const minute = useMinute();
  const state = useMemo(() => ({ ...saved, now: Math.max(saved.now, minute) }), [saved, minute]);
  const suggestion = useSuggestion(state);
  const [open, setOpen] = useState<OpenPanel>(null);
  const view = describeWall(state, suggestion, byId);
  const close = () => setOpen(null);

  const wear = async () => {
    const { session, context, planned } = suggestion;
    const body = {
      ids: view.items.map(item => item.id),
      occ: context.occ,
      ...(planned && { planId: planned.plan.id }),
    };
    if (await act('POST', '/api/wear', body, 'Wearing')) {
      close();
      showWhatIsOn(session);
    }
  };
  /** Another piece while out. */
  const changeWorn = (place: Slot, id: string | null) => {
    const { occ, planId } = view.outings.current!;
    const changed: Outfit = { ...view.outfit, [place]: id ? byId(id) : undefined };
    const ids = pieces(changed).map(item => item.id);
    return act(
      'POST',
      '/api/wear',
      { ids, occ, change: true, ...(planId && { planId }) },
      'Changed',
    );
  };
  const pickPiece = (place: Slot, id: string | null) => {
    close();
    if (id === (view.outfit[place]?.id ?? null)) {
      return;
    }
    if (view.mode === 'wearing') {
      changeWorn(place, id);
    } else {
      swapPiece(suggestion, place, id);
    }
  };
  const showAnother = () => {
    if (suggestion.outfit) {
      passOver(suggestion.outfit);
    }
    const message = showAnotherOutfit(suggestion);
    if (message) {
      say(message);
    }
  };

  return {
    state,
    /** When the server was last heard. */
    savedAt: saved.now,
    minute,
    isOffline,
    isTablet: state.role === 'tablet',
    suggestion,
    view,
    open,
    setOpen,
    close,
    toggle: (kind: 'laundry' | 'tablet') => setOpen(open?.kind === kind ? null : { kind }),
    startOver: () => {
      close();
      askAgain({ occ: null, planId: null, home: false });
    },
    wear,
    pickPiece,
    showAnother,
    stopWearing: () => act('POST', '/api/wear/cancel', undefined, 'Cancelled'),
    sendToLaundry: (item: Item) => {
      const outing = view.home.on!.id;
      return act('POST', '/api/piece', { id: item.id, to: 'basket', outing }, 'In laundry');
    },
  };
}
export type Wall = ReturnType<typeof useWall>;
