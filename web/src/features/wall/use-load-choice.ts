import { useState } from 'react';
import { dryText } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { changed, type Wash } from '../../../../shared/washing.ts';
import { useApp } from '../../lib/store.tsx';
import { type Due, startLoad } from '../../ui/suggest.ts';

/** Which pieces of a load go in now. What is left out stays in the laundry, and the settings follow what is in. */
export function useLoadChoice(load: Wash, due: Map<string, Due>, close: () => void) {
  const { s: state, act } = useApp();
  const [leftOutIds, setLeftOutIds] = useState<string[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const now = Date.now();
  const items = load.items.filter(item => !leftOutIds.includes(item.id));
  const wash = leftOutIds.length ? changed(load, items, state.machine, state.settings) : load;
  const [firstDue] = items
    .flatMap(item => due.get(item.id) ?? [])
    .sort((one, other) => one.by - other.by);
  // as if it started now
  const washing = items.map(
    (item): Item => ({
      ...item,
      status: 'washing',
      washAt: now,
      washMin: wash.set?.programme.minutes,
    }),
  );
  const start = async () => {
    setIsBusy(true);
    if (await startLoad(act, wash)) {
      close();
    } else {
      setIsBusy(false);
    }
  };
  return {
    now,
    items,
    wash,
    firstDue,
    readyText: dryText(washing, now, state.settings),
    isBusy,
    start,
    isIn: (item: Item) => !leftOutIds.includes(item.id),
    setIsIn: (item: Item, isIn: boolean) =>
      setLeftOutIds(isIn ? leftOutIds.filter(id => id !== item.id) : [...leftOutIds, item.id]),
    leaveOut: (some: Item[]) => setLeftOutIds([...leftOutIds, ...some.map(item => item.id)]),
  };
}
export type LoadChoice = ReturnType<typeof useLoadChoice>;
