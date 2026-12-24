// The tablet on the wall: what is on, at home or outside, what to put on, and where each piece goes on the way home. One wet finger, no scrolling on an iPad.
import { clsx } from 'clsx';
import { useLayoutEffect, useRef, useState } from 'react';
import { HomeClothesSheet } from '../wardrobe/HomeClothesSheet.tsx';
import { LaundryBlock } from './LaundryBlock.tsx';
import { NightScreen } from './NightScreen.tsx';
import { getPixelShift } from './pixel-shift.ts';
import { useAwake } from './use-awake.ts';
import { useFullScreen } from './use-full-screen.ts';
import { MINUTE } from './use-minute.ts';
import { useNewVersion } from './use-new-version.ts';
import { useNight } from './use-night.ts';
import { useRoom } from './use-room.ts';
import { useWall } from './use-wall.ts';
import { WallHeader } from './WallHeader.tsx';
import { WallMain } from './WallMain.tsx';

/** How far down the page the wall starts: the offline bar and the notch sit above. */
function useTopOffset() {
  const box = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  useLayoutEffect(() => {
    if (box.current) {
      setOffset(box.current.getBoundingClientRect().top + scrollY);
    }
  });
  return { box, offset };
}

export function WallScreen() {
  const wall = useWall();
  const { state, view, open } = wall;
  const { isFit, isLandscape } = useRoom();
  const { box, offset } = useTopOffset();
  const night = useNight({ now: state.now, minute: wall.minute, startOver: wall.startOver });
  useAwake();
  useFullScreen();
  useNewVersion(() => night.isQuietFor(10 * MINUTE));
  if (night.isBlack) {
    return <NightScreen state={state} onWake={night.wake} />;
  }

  const isBeside = isFit && isLandscape;
  const header = <WallHeader wall={wall} isFit={isFit} isBeside={isBeside} />;
  const laundry = state.items.length > 0 && view.mode !== 'away' && (
    <LaundryBlock wall={wall} isBeside={isBeside} />
  );
  return (
    <div
      ref={box}
      className={isFit ? 'overflow-hidden' : ''}
      style={isFit ? { height: `calc(100dvh - ${offset}px)` } : { minHeight: '100dvh' }}
    >
      <div
        className={clsx(
          'flex p-4 sm:p-6',
          isBeside ? 'h-full gap-8' : ['flex-col gap-5', isFit ? 'h-full' : 'min-h-dvh'],
          night.isLate && '[&_img]:brightness-75 [&_.bg-tile]:bg-neutral-400',
        )}
        style={isFit ? getPixelShift(state.now) : undefined}
      >
        {!isBeside && header}
        <section
          aria-label="What to wear"
          className={clsx('flex min-w-0 flex-1 flex-col gap-4', isFit && 'min-h-0')}
        >
          <WallMain wall={wall} isFit={isFit} onDarken={night.darken} />
        </section>
        {isBeside ? (
          <aside className="flex w-[316px] shrink-0 flex-col justify-between gap-4">
            {header}
            {laundry}
          </aside>
        ) : (
          laundry
        )}
        {open?.kind === 'home' && <HomeClothesSheet close={wall.close} />}
      </div>
    </div>
  );
}
