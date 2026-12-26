import { useMemo, useState } from 'react';
import {
  type Ctx,
  type Outfit,
  outfitOf,
  type Planned,
  pieces,
  slot,
  wday,
} from '../../../../shared/logic.ts';
import type { Item, Outing, Slot } from '../../../../shared/types.ts';
import {
  findChosenTab,
  findCurrentKey,
  listStyleTabs,
  type StyleTab,
  showTab,
} from '../../components/stage/style-tabs.ts';
import { useApp } from '../../lib/store.tsx';
import { findHomeOutfit } from './home-outfit.ts';
import { useOutfitActions } from './use-outfit-actions.ts';
import { listToPutAway } from './use-sorting.ts';
import { swapPiece, useSuggestion } from './use-suggestion.ts';

/** What was opened, instead of the wash and the plan in the second column, or over the page on a phone. */
type Opened =
  | { kind: 'swap'; item: Item }
  /** One of the clothes for at home. Without `item` one is added. */
  | { kind: 'home-piece'; item?: Item }
  | { kind: 'back-home'; outingId: string }
  | { kind: 'home-clothes' };

/** What is opened and can be shown, with all it needs. */
export type OpenPanel =
  | {
      kind: 'swap';
      place: Slot;
      outfit: Outfit;
      context: Ctx;
      planned?: Map<string, Planned['plan']>;
      onPick: (id: string | null) => void;
    }
  | { kind: 'home-piece'; item?: Item }
  | { kind: 'back-home'; outing: Outing };

/** The clothes that are shown: what somebody went out in, those for at home, or an outfit to put on. */
export type View = 'worn' | 'home' | 'suggestion';

/** What was worn outside today. `left`: outfits that were changed for another one there and still have to be put away. */
function useOutings() {
  const { s: state } = useApp();
  const day = useMemo(
    () => state.day.filter(outing => wday(outing.at) === wday(state.now)),
    [state],
  );
  const left = day.filter(
    outing => outing.end && !outing.home && listToPutAway(outing, state.day).length,
  );
  return {
    day,
    outside: day.findLast(outing => !outing.end && !outing.home),
    left: left.reverse(),
  };
}

const chooseView = (outside: Outing | undefined, tab: string, currentTab: string): View => {
  if (outside && tab === currentTab) {
    return 'worn';
  }
  return tab === 'home' ? 'home' : 'suggestion';
};

/** Everything that Today shows, and what can be done there. */
export function useToday() {
  const { s: state, byId } = useApp();
  const suggestion = useSuggestion(state);
  const [opened, setOpened] = useState<Opened | null>(null);
  const close = () => setOpened(null);
  const actions = useOutfitActions(suggestion, close);
  const { day, outside, left } = useOutings();

  const tabs = listStyleTabs(state, suggestion, outside);
  const tab = findChosenTab(state, suggestion, tabs, outside).key;
  const currentTab = findCurrentKey(state, outside);
  const view = chooseView(outside, tab, currentTab);

  const outfit = view === 'suggestion' ? suggestion.outfit : null;
  const worn = view === 'worn' ? outside!.ids.map(byId).filter(item => !!item) : [];

  const describeSwap = (item: Item): OpenPanel | null => {
    const place = slot(item);
    if (view === 'worn') {
      const context = { ...suggestion.context, occ: outside!.occ, at: undefined };
      // two accessories share a place: the one that was tapped is the one to change
      const current = worn.find(({ id }) => id === item.id) ?? outfitOf(worn)[place];
      const outfit = { ...outfitOf(worn), [place]: current };
      const onPick = (id: string | null) => actions.changeWorn(outside!, current, id);
      return { kind: 'swap', place, outfit, context, onPick };
    }
    return (
      outfit && {
        kind: 'swap',
        place,
        outfit,
        context: suggestion.context,
        planned: suggestion.kept,
        onPick: id => swapPiece(suggestion, place, id),
      }
    );
  };
  const findPanel = (): OpenPanel | null => {
    if (opened?.kind === 'back-home') {
      const outing = day.find(({ id }) => id === opened.outingId);
      return outing ? { kind: 'back-home', outing } : null;
    }
    if (opened?.kind === 'swap') {
      return describeSwap(opened.item);
    }
    return opened?.kind === 'home-piece' && view === 'home' ? opened : null;
  };

  return {
    suggestion,
    view,
    /** What somebody is wearing outside. */
    outside,
    left,
    /** The outfit that is suggested, when one is shown. */
    outfit,
    /** The plan whose outfit is shown. */
    shownPlanId: view === 'suggestion' ? suggestion.planned?.plan.id : undefined,
    worn,
    atHome: findHomeOutfit(state),
    tabs: {
      list: tabs,
      selected: tab,
      current: currentTab,
      select: (next: StyleTab) => {
        close();
        showTab(state, next, outside);
      },
    },
    panel: findPanel(),
    isChoosingHomeClothes: opened?.kind === 'home-clothes',
    isChanging: (item: Item) => {
      if (opened?.kind === 'swap') {
        return view === 'worn' ? opened.item.id === item.id : slot(opened.item) === slot(item);
      }
      return opened?.kind === 'home-piece' && opened.item?.id === item.id;
    },
    openSwap: (item: Item) => setOpened({ kind: 'swap', item }),
    openHomePiece: (item?: Item) => setOpened({ kind: 'home-piece', item }),
    openHomeClothes: () => setOpened({ kind: 'home-clothes' }),
    openBackHome: (outing: Outing) => setOpened({ kind: 'back-home', outingId: outing.id }),
    close,
    wear: () => actions.wear(pieces(outfit!)),
    takeAnother: () => {
      close();
      actions.showAnother();
    },
    cancelWearing: () => {
      close();
      actions.cancelWearing();
    },
  };
}
export type Today = ReturnType<typeof useToday>;
