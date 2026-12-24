// What a screen puts in the bar at the top. On a phone it takes the place of the logo; where the bar holds the four tabs already, it stands above the page.
import { type ReactNode, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const SPOT_ID = 'bar-spot';
/** From here on the bar holds the four tabs (`lg` of Tailwind). */
const WIDE = 1024;
const isLow = () => innerWidth < WIDE;

export interface TopBarProps {
  children: ReactNode;
  /** The page has a way back of its own, so the button to You goes too. */
  isAlone?: boolean;
}

export function TopBar({ children, isAlone }: TopBarProps) {
  const [spot, setSpot] = useState<HTMLElement | null>(null);
  const [low, setLow] = useState(isLow);
  useLayoutEffect(() => {
    const look = () => setLow(isLow());
    setSpot(document.getElementById(SPOT_ID));
    addEventListener('resize', look);
    return () => removeEventListener('resize', look);
  }, []);
  if (!spot) {
    return null;
  }
  const row = (
    <div data-alone={isAlone || undefined} className="flex w-full items-center gap-1">
      {children}
    </div>
  );
  return low ? createPortal(row, spot) : <div className="mb-3">{row}</div>;
}

/** The place in the bar. Empty, it takes no room, and the logo is there. */
export const TopBarSpot = () => (
  <div id={SPOT_ID} className="flex min-w-0 flex-1 empty:hidden lg:hidden" />
);

/** For the bar around it: the logo gives way to what a screen puts there. */
export const TOP_BAR =
  'max-lg:[&:has(#bar-spot:not(:empty))_[data-logo]]:hidden max-lg:[&:has([data-alone])_[data-you]]:hidden';
