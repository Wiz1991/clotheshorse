import { useSyncExternalStore } from 'react';

const PHONE = '(max-width:700px)';

function subscribe(onChange: () => void) {
  const query = matchMedia(PHONE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Narrow enough to take one photo at a time. */
export const useIsPhone = () => useSyncExternalStore(subscribe, () => matchMedia(PHONE).matches);
