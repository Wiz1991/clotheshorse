import { useEffect, useState } from 'react';
import { disablePush, enablePush, type PushState, pushState } from '../../../lib/push.ts';
import { useApp } from '../../../lib/store.tsx';

/** Whether alerts are on in this browser. Null until it has answered. */
export function useDeviceAlerts() {
  const { act, say } = useApp();
  const [state, setState] = useState<PushState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // the permission can change in the settings of the browser, so look again on the way back
  useEffect(() => {
    const look = () => {
      pushState().then(setState, () => setState('unsupported'));
    };
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);

  const turnOff = async () => {
    await disablePush();
    setState('off');
    say('Alerts off');
  };
  const turnOn = async () => {
    const reached = await enablePush();
    setState(reached);
    if (reached === 'on') {
      await act('POST', '/api/push/test', undefined, 'Alerts on');
    }
  };
  const toggle = async () => {
    if (isBusy) {
      return;
    }
    setIsBusy(true);
    try {
      await (state === 'on' ? turnOff() : turnOn());
    } catch (error) {
      say((error as Error).message, { bad: true });
    }
    setIsBusy(false);
  };
  return { state, toggle };
}
