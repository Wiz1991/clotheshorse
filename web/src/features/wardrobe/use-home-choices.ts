import { useMemo } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';
import { findHomeOutfit } from '../today/home-outfit.ts';
import { listHomeChoices } from './home-clothes.ts';
import { findNotReady } from './looks.ts';

/** What could be worn at home in the place of `current`, or on top of the rest, and the ways to say so. */
export function useHomeChoices(current: Item | undefined, close: () => void) {
  const { s: state, act } = useApp();
  const homeIds = findHomeOutfit(state).items.map(item => item.id);
  const all = useMemo(() => listHomeChoices(state.items, homeIds, current), [state.items]);
  const notReady = new Set(findNotReady(state.items, state).map(item => item.id));
  const canPick = (item: Item) => !notReady.has(item.id) || item.id === current?.id;

  const pick = async (item: Item) => {
    close();
    if (item.id !== current?.id) {
      await act('POST', '/api/home', { add: item.id }, 'At home');
    }
  };
  const takeOff = async () => {
    close();
    const set = homeIds.filter(id => id !== current?.id);
    const ids = set.filter(id => state.items.some(item => item.id === id) && !notReady.has(id));
    await act('POST', '/api/home', { ids, set }, 'At home');
  };
  return {
    ready: all.filter(canPick),
    unavailable: all.filter(item => !canPick(item)),
    pick,
    /** Not there when it is the only piece. */
    takeOff: current && homeIds.length > 1 ? takeOff : undefined,
  };
}
