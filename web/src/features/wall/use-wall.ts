import { useMemo, useState } from 'react';
import { type Outfit, pieces } from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';
import { another, swap, useSuggestion } from '../../ui/suggest.ts';
import { askAgain, showWhatIsOn } from '../today/suggestion-session.ts';
import { passOver } from '../today/use-suggestion.ts';
import { useMinute } from './use-minute.ts';
import { describeWall } from './wall-view.ts';

/** What stands in the place of the outfit. `home` is a dialog over it. */
export type OpenPanel =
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
    const session = suggestion.c;
    const body = {
      ids: view.items.map(item => item.id),
      occ: suggestion.ctx.occ,
      ...(suggestion.planned && { planId: suggestion.planned.plan.id }),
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
      swap(suggestion, place, id);
    }
  };
  const showAnother = () => {
    if (suggestion.o) {
      passOver(suggestion.o);
    }
    const message = another(suggestion);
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
