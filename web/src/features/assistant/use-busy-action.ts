import { useState } from 'react';
import { useApp } from '../../lib/store.tsx';

/** Runs one action at a time. What goes wrong is shown as a message. */
export function useBusyAction() {
  const { say: showMessage } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      showMessage((error as Error).message, { bad: true });
    } finally {
      setIsBusy(false);
    }
  };
  return { isBusy, run };
}
