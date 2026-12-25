import { useEffect, useState } from 'react';
import { api } from '../../../lib/api.ts';
import type { ShareKey } from './setting-types.ts';

/** The address that the Shortcut sends to. Made straight away when there is none yet, so that one tap copies it: Safari only lets a page copy during the tap. */
export function useShareAddress() {
  const [address, setAddress] = useState('');
  /** There is one already, on some phone. It can't be shown, and a new one would end it. */
  const [isInUse, setIsInUse] = useState(false);
  const [error, setError] = useState('');
  const make = async () => {
    setError('');
    try {
      const { data } = await api<{ data: { key: string } }>('POST', '/api/share-key');
      setAddress(`${location.origin}/api/share/${data.key}`);
      setIsInUse(false);
    } catch (problem) {
      setError((problem as Error).message);
    }
  };
  useEffect(() => {
    api<{ data: ShareKey | null }>('GET', '/api/share-key').then(
      ({ data }) => (data ? setIsInUse(true) : make()),
      problem => setError(problem.message),
    );
  }, []);
  return { address, isInUse, error, make };
}
