// The time and the state, moving on while a screen is open.
import { useEffect, useMemo, useState } from 'react';
import type { State } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';

const TWO_MINUTES = 120_000;

/** The time, ticking, so deadlines and drying times move without a reload. */
export function useNow(interval = 15_000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = setInterval(update, interval);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [interval]);
  return now;
}

/** The state with a clock that keeps going when the server cannot be reached. */
export function useLiveState(now: number): State {
  const { s: state } = useApp();
  const stepsBehind = Math.floor(Math.max(0, now - state.now) / TWO_MINUTES);
  return useMemo(() => (stepsBehind ? { ...state, now } : state), [state, stepsBehind]);
}
