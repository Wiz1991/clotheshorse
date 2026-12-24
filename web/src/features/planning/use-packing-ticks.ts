import { useMemo, useRef, useState } from 'react';
import type { Trip } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';

export const getTripUrl = (trip: Trip) => '/api/trips/' + encodeURIComponent(trip.id);

/** What is on its way to the server. */
interface Queue {
  last: Promise<unknown>;
  openCount: number;
  /** what is ticked once all of it has arrived */
  packed: string[];
}
interface TickOptions {
  /** outfits that have to stay as they are from now on */
  swaps?: Trip['swaps'];
  toast?: string;
}

/** Ticks show at once and are sent one after the other, so quick fingers on a slow phone never undo each other. */
export function usePackingTicks(saved: Trip) {
  const { act } = useApp();
  const [draft, setDraft] = useState<string[] | null>(null);
  const queue = useRef<Queue>({ last: Promise.resolve(), openCount: 0, packed: saved.packed });
  if (!queue.current.openCount) {
    queue.current.packed = saved.packed;
  }
  const trip = useMemo(() => (draft ? { ...saved, packed: draft } : saved), [saved, draft]);

  const tick = (ids: string[], isPacked: boolean, { swaps, toast }: TickOptions = {}) => {
    const { current } = queue;
    const packed = isPacked
      ? [...new Set([...current.packed, ...ids])]
      : current.packed.filter(id => !ids.includes(id));
    current.packed = packed;
    current.openCount++;
    setDraft(packed);
    const send = async () => {
      const answer = await act(
        'PATCH',
        getTripUrl(trip),
        { packed, ...(swaps && { swaps }) },
        toast,
      );
      current.openCount--;
      if (!current.openCount) {
        setDraft(null);
      }
      return answer;
    };
    const sent = current.last.then(send);
    current.last = sent;
    return sent;
  };
  return { trip, tick, waitForTicks: () => queue.current.last };
}
