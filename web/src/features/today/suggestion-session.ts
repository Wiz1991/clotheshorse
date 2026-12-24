// What was tapped on Today in this session: the style, and pieces that were swapped. It lives here, so Today and the wall agree and nothing is lost by visiting another screen. A new day starts clean.
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { Occasion, Slot } from '../../../../shared/types.ts';

/** Garments by the slot they are in. `null`: that slot is left out. */
export type SlotIds = Partial<Record<Slot, string | null>>;

export interface Session {
  day: string;
  occ: Occasion | null;
  planId: string | null;
  /** Looking at the clothes for at home while being out. */
  home?: boolean;
  /** Pieces the person chose. They survive a shuffle. */
  lock: SlotIds;
  /** Looks already shown for this question. */
  seen: string[];
  /** The outfit `o` that is on screen, so a background refresh never swaps it under a finger. */
  pin: { o: SlotIds; temp: number; rain: boolean } | null;
}

export const startSession = (day: string): Session => ({
  day,
  occ: null,
  planId: null,
  lock: {},
  seen: [],
  pin: null,
});

let session = startSession('');
const listeners = new Set<() => void>();

const getSession = () => session;
const listen = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function updateSession(change: Partial<Session>) {
  session = { ...session, ...change };
  listeners.forEach(listener => listener());
}

/** A different question: start the row of suggestions again. */
export const askAgain = (change: Partial<Session> = {}) =>
  updateSession({ lock: {}, seen: [], pin: null, ...change });

/** Back to what is on, once `asked` has been saved. Somebody who tapped something else in the meantime stays there. */
export function showWhatIsOn(asked: Session) {
  const isSameQuestion =
    session.occ === asked.occ && session.planId === asked.planId && !!session.home === !!asked.home;
  if (isSameQuestion) {
    askAgain({ occ: null, planId: null, home: false });
  }
}

export function useSession(day: string): Session {
  const current = useSyncExternalStore(listen, getSession);
  const clean = useMemo(() => startSession(day), [day]);
  useEffect(() => {
    if (session.day !== day) {
      updateSession(startSession(day));
    }
  }, [day]);
  return current.day === day ? current : clean;
}

/** Keeps what is on screen, unless the day has changed since. */
export function pinOutfit(day: string, pin: Session['pin']) {
  if (session.day === day) {
    updateSession({ pin });
  }
}
