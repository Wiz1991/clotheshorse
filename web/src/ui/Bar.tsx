// What a screen puts in the bar at the top. On a phone it takes the place of the logo; where the bar holds the four tabs already, it stands above the page.
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const SPOT = 'bar-spot';
/** `alone`: the page has a way back of its own, so the button to You goes too. */
export function TopBar({ children, alone }: { children: ReactNode; alone?: boolean }) {
  const [spot, setSpot] = useState<HTMLElement | null>(null);
  const [low, setLow] = useState(innerWidth < 1024);
  useLayoutEffect(() => {
    const look = () => setLow(innerWidth < 1024);
    setSpot(document.getElementById(SPOT));
    addEventListener('resize', look);
    return () => removeEventListener('resize', look);
  }, []);
  if (!spot) return null;
  const row = <div data-alone={alone || undefined} className="flex w-full items-center gap-1">{children}</div>;
  return low ? createPortal(row, spot) : <div className="mb-3">{row}</div>;
}
/** The place in the bar. Empty, it takes no room, and the logo is there. */
export const BarSpot = () => <div id={SPOT} className="flex min-w-0 flex-1 empty:hidden lg:hidden" />;
/** For the bar around it: the logo gives way to what a screen puts there. */
export const BAR = 'max-lg:[&:has(#bar-spot:not(:empty))_[data-logo]]:hidden max-lg:[&:has([data-alone])_[data-you]]:hidden';
