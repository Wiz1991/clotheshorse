import { useState } from 'react';

/** Whether something is under way, and the way to start it. */
export function useBusy() {
  const [isBusy, setIsBusy] = useState(false);
  const run = async <T>(deed: () => Promise<T>): Promise<T> => {
    setIsBusy(true);
    try {
      return await deed();
    } finally {
      setIsBusy(false);
    }
  };
  return [isBusy, run] as const;
}
