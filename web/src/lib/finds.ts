// What the search for clothes knows beyond the finds themselves: the style it saw, what it learned, and the last run.
import { useEffect, useState } from 'react';
import type { FindsInfo } from '../../../shared/types.ts';
import { api } from './api.ts';
import { useApp } from './store.tsx';

/** Loaded again whenever something in the app changed. Null until it is there. */
export function useFindsInfo(): FindsInfo | null {
  const { s: state } = useApp();
  const [info, setInfo] = useState<FindsInfo | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    api<{ data: FindsInfo }>('GET', '/api/finds', undefined, stop.signal)
      .then(answer => setInfo(answer.data))
      .catch(() => {}); // the finds are still shown without it
    return () => stop.abort();
  }, [state.rev]);
  return info;
}
