import { useState } from 'react';

/** Saves and then closes. When it did not work, it can be tried again. */
export function useSave(save: () => Promise<unknown>, close: () => void) {
  const [isBusy, setIsBusy] = useState(false);
  const run = async () => {
    setIsBusy(true);
    if (await save()) {
      close();
    } else {
      setIsBusy(false);
    }
  };
  return { isBusy, run };
}
