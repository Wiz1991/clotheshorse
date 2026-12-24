import { useEffect, useState } from 'react';
import { api } from '../../../lib/api.ts';

/** Small facts that are not part of the shared state. Read again when `revision` changes. */
export function useFetched<Data>(address: string, revision: number): Data | null {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    let isCurrent = true;
    api<{ data: Data }>('GET', address).then(
      answer => isCurrent && setData(answer.data),
      () => {
        /* offline: what is on the page stays */
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [address, revision]);
  return data;
}
