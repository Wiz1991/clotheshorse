// What the phone itself does while somebody stands in front of it.
import { useEffect, useState } from 'react';
import { isTilted } from '../../../lib/pose/index.ts';

/** Keep the screen on. */
export function useScreenAwake() {
  useEffect(() => {
    let isOver = false;
    let lock: WakeLockSentinel | null = null;
    const request = async () => {
      if (isOver || document.hidden || (lock && !lock.released)) {
        return;
      }
      try {
        // older browsers have no wake lock at all
        const wakeLock: WakeLock | undefined = navigator.wakeLock;
        const granted = (await wakeLock?.request('screen')) ?? null;
        if (isOver) {
          granted?.release();
        } else {
          lock = granted;
        }
      } catch {
        // not supported
      }
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      isOver = true;
      document.removeEventListener('visibilitychange', request);
      lock?.release();
    };
  }, []);
}

/** iPhones ask before they tell which way they are held. */
function canReadTilt() {
  const orientation = globalThis.DeviceOrientationEvent as
    | { requestPermission?: unknown }
    | undefined;
  return !!orientation && typeof orientation.requestPermission !== 'function';
}

const MOST_COUNTED = 20;
const TILTED_FROM = 12;

/** Is the phone crooked? Only where the browser tells without asking; an iPhone would put a question in the way. */
export function useTilt() {
  const [isCrooked, setIsCrooked] = useState(false);
  useEffect(() => {
    if (!canReadTilt()) {
      return;
    }
    // a short movement does not count
    let count = 0;
    const handleOrientation = ({ beta, gamma }: DeviceOrientationEvent) => {
      if (beta === null || gamma === null) {
        return;
      }
      count = isTilted(beta, gamma) ? Math.min(MOST_COUNTED, count + 1) : Math.max(0, count - 2);
      setIsCrooked(count > TILTED_FROM);
    };
    addEventListener('deviceorientation', handleOrientation);
    return () => removeEventListener('deviceorientation', handleOrientation);
  }, []);
  return isCrooked;
}
