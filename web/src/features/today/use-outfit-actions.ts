import { exchange, type Outfit, pieces } from '../../../../shared/logic.ts';
import type { Item, Outing } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { useApp } from '../../lib/store.tsx';
import { showWhatIsOn } from './suggestion-session.ts';
import { type CurrentSuggestion, showAnotherOutfit } from './use-suggestion.ts';

const listIds = (outfit: Outfit) => pieces(outfit).map(item => item.id);

/** What can be done with an outfit, on Today and on the wall. */
export function useOutfitActions(suggestion: CurrentSuggestion, close: () => void) {
  const { act, say, byId } = useApp();
  return {
    wear: async (items: Item[]) => {
      const { session, context, planned } = suggestion;
      const body = {
        ids: items.map(item => item.id),
        occ: context.occ,
        ...(planned && { planId: planned.plan.id }),
      };
      if (await act('POST', '/api/wear', body, 'Wearing')) {
        close();
        showWhatIsOn(session);
      }
    },
    /** Another piece while out. */
    changeWorn: (
      { ids, occ, planId }: Outing,
      current: Item | undefined,
      nextId: string | null,
    ) => {
      const worn = ids.flatMap(id => byId(id) ?? []);
      const next = nextId ? byId(nextId) : undefined;
      const body = {
        ids: exchange(worn, current, next).map(item => item.id),
        occ,
        change: true,
        ...(planId && { planId }),
      };
      return act('POST', '/api/wear', body, 'Changed');
    },
    showAnother: () => {
      if (suggestion.outfit) {
        // that it was passed over is lost without a connection, and the next one shows all the same
        void api('POST', '/api/skip', { ids: listIds(suggestion.outfit) }).catch(() => {});
      }
      const message = showAnotherOutfit(suggestion);
      if (message) {
        say(message);
      }
    },
    cancelWearing: () => act('POST', '/api/wear/cancel', undefined, 'Cancelled'),
  };
}
