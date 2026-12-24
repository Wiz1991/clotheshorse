import { useRef, useState } from 'react';

type Change<T> = (list: T[]) => T[];

/** A list that is saved as a whole. Two quick taps both count: the second starts from the first, not from what the server said last. */
export function useList<T>(
  saved: T[],
  send: (list: T[], text: string) => Promise<unknown>,
): [T[], (change: Change<T>, text?: string) => void] {
  /** Only there while something is being saved. */
  const [unsaved, setUnsaved] = useState<T[] | null>(null);
  const latest = useRef(saved);
  const changeCount = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  if (!unsaved) {
    latest.current = saved;
  }

  const update = (change: Change<T>, text = 'Saved') => {
    const next = change(latest.current);
    latest.current = next;
    changeCount.current += 1;
    const number = changeCount.current;
    setUnsaved(next);
    // one after the other, or a slow connection could bring the older list last
    queue.current = queue.current
      .then(() => send(next, text))
      .catch(() => {}) // what was refused is as it was before
      .finally(() => {
        if (number === changeCount.current) {
          setUnsaved(null);
        }
      });
  };
  return [unsaved ?? saved, update];
}
