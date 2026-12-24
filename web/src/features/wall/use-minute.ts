import { useEffect, useState } from 'react';

export const MINUTE = 60_000;
/** Just past the minute, because a timer may go off a little early. */
const MARGIN = 20;

const findTimeLeft = () => MINUTE - (Date.now() % MINUTE) + MARGIN;

/** The minute, on the minute. */
export function useMinute() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setNow(Date.now());
      timer = window.setTimeout(tick, findTimeLeft());
    };
    timer = window.setTimeout(tick, findTimeLeft());
    const catchUp = () => {
      if (!document.hidden) {
        setNow(Date.now());
      }
    };
    document.addEventListener('visibilitychange', catchUp);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', catchUp);
    };
  }, []);
  return now;
}
