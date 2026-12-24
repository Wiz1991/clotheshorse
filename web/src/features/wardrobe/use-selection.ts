// Several pieces at once: a tap ticks one, a tap with shift everything from the last one on.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Item } from '../../../../shared/types.ts';

const OPEN_LAYER = '[role=dialog],[role=menu],[role=listbox]';

function toggleId(selected: Set<string>, id: string) {
  const next = new Set(selected);
  if (!next.delete(id)) {
    next.add(id);
  }
  return next;
}

function addRange(selected: Set<string>, range: Item[]) {
  return new Set([...selected, ...range.map(item => item.id)]);
}

function useEscape(isActive: boolean, stop: () => void) {
  useEffect(() => {
    if (!isActive) {
      return;
    }
    const stopOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector(OPEN_LAYER)) {
        stop();
      }
    };
    addEventListener('keydown', stopOnEscape);
    return () => removeEventListener('keydown', stopOnEscape);
  }, [isActive]);
}

/** `items`: the list in the order on screen. While nothing is being selected a tap opens the piece. */
export function useSelection(items: Item[], open: (id: string) => void) {
  const [isPicking, setIsPicking] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const lastId = useRef<string | null>(null);
  const latest = useRef({ items, isPicking });
  latest.current = { items, isPicking };

  const stop = () => {
    setIsPicking(false);
    setSelected(new Set());
    lastId.current = null;
  };
  useEscape(isPicking, stop);

  // stays the same function, so that a tap does not redraw every card
  const tap = useCallback((item: Item, isRange: boolean) => {
    if (!latest.current.isPicking) {
      open(item.id);
      return;
    }
    const fromId = lastId.current;
    lastId.current = item.id;
    setSelected(before => {
      const list = latest.current.items;
      const from = list.findIndex(other => other.id === fromId);
      const to = list.findIndex(other => other.id === item.id);
      return isRange && from >= 0
        ? addRange(before, list.slice(Math.min(from, to), Math.max(from, to) + 1))
        : toggleId(before, item.id);
    });
  }, []);

  return { isPicking, selected, setSelected, start: () => setIsPicking(true), stop, tap };
}
