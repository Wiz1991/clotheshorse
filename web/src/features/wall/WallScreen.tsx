// The tablet on the wall: what is on, at home or outside, what to put on, and where each piece goes on the way home. One wet finger, no scrolling on an iPad.
import { clsx } from 'clsx';
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type State } from '../../../../shared/types.ts';
import { time } from '../../lib/words.ts';
import { HomeClothesSheet } from '../wardrobe/HomeClothesSheet.tsx';
import { summariseWeather } from '../weather/forecast.ts';
import { LaundryBlock } from './LaundryBlock.tsx';
import { MINUTE } from './use-minute.ts';
import { useNight } from './use-night.ts';
import { useWall } from './use-wall.ts';
import { WallHeader } from './WallHeader.tsx';
import { WallMain } from './WallMain.tsx';

// older versions of Safari have these under names of their own
interface SafariDocument extends Document {
  webkitFullscreenElement?: Element | null;
}
interface SafariElement extends HTMLElement {
  webkitRequestFullscreen?: HTMLElement['requestFullscreen'];
}

const isInstalled = () =>
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
  !!(navigator as { standalone?: boolean }).standalone;

function enterFullScreen() {
  const page = document.documentElement as SafariElement;
  try {
    const request = page.requestFullscreen ?? page.webkitRequestFullscreen;
    Promise.resolve(request?.call(page, { navigationUI: 'hide' })).catch(() => {});
  } catch {
    // not supported
  }
}

/** Full screen on the first tap, once. Someone who leaves it on purpose is left alone. */
function useFullScreen() {
  useEffect(() => {
    if (isInstalled()) {
      return;
    }
    const wall = document as SafariDocument;
    const enterOnTap = (event: Event) => {
      if ((event.target as Element).closest?.('a')) {
        return;
      }
      document.removeEventListener('click', enterOnTap);
      if (!wall.fullscreenElement && !wall.webkitFullscreenElement) {
        enterFullScreen();
      }
    };
    document.addEventListener('click', enterOnTap);
    return () => {
      document.removeEventListener('click', enterOnTap);
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, []);
}

const findAppScript = (page: Document) =>
  [...page.querySelectorAll('script[type=module][src]')]
    .map(script => script.getAttribute('src')!)
    .find(address => /\/assets\//.test(address));

async function fetchAppScript() {
  const answer = await fetch('/', { cache: 'no-store' });
  if (!answer.ok) {
    return undefined;
  }
  return findAppScript(new DOMParser().parseFromString(await answer.text(), 'text/html'));
}

/** After an update on the server the wall loads the new version by itself, when nobody is using it. */
function useNewVersion(isQuiet: () => boolean) {
  useEffect(() => {
    const current = findAppScript(document);
    if (!current) {
      return;
    }
    const check = async () => {
      if (!isQuiet() || document.hidden) {
        return;
      }
      try {
        const latest = await fetchAppScript();
        if (latest && latest !== current) {
          location.reload();
        }
      } catch {
        // offline
      }
    };
    const timer = setInterval(check, 15 * MINUTE);
    return () => clearInterval(timer);
  }, []);
}

/** Keep the screen on. The lock is lost whenever the page is hidden, and Safari may want a tap first. */
function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let isGone = false;
    const requestLock = async () => {
      if (isGone || document.hidden || (lock && !lock.released)) {
        return;
      }
      try {
        const granted = await navigator.wakeLock?.request('screen');
        if (isGone) {
          granted?.release();
        } else {
          lock = granted ?? null;
        }
      } catch {
        // not allowed or not supported: the tablet's own setting decides
      }
    };
    requestLock();
    document.addEventListener('visibilitychange', requestLock);
    document.addEventListener('pointerdown', requestLock);
    return () => {
      isGone = true;
      document.removeEventListener('visibilitychange', requestLock);
      document.removeEventListener('pointerdown', requestLock);
      lock?.release().catch(() => {});
    };
  }, []);
}

interface Room {
  /** On an iPad everything fits on the screen, phones scroll. */
  isFit: boolean;
  isLandscape: boolean;
}

const measureRoom = (): Room => ({
  isFit: innerWidth >= 640 && innerHeight >= 600,
  isLandscape: innerWidth > innerHeight,
});

function useRoom(): Room {
  const [room, setRoom] = useState(measureRoom);
  useEffect(() => {
    const update = () =>
      setRoom(before => {
        const next = measureRoom();
        const isSame = next.isFit === before.isFit && next.isLandscape === before.isLandscape;
        return isSame ? before : next;
      });
    addEventListener('resize', update);
    return () => removeEventListener('resize', update);
  }, []);
  return room;
}

const STEPS = [
  [0, 0],
  [3, 1],
  [5, 4],
  [2, 5],
  [-2, 4],
  [-5, 2],
  [-4, -2],
  [-1, -5],
  [3, -4],
  [5, -1],
];

/** Moves the picture a few pixels every three minutes, because it stands on the screen all day. */
function getPixelShift(now: number): CSSProperties {
  const [x, y] = STEPS[Math.floor(now / (3 * MINUTE)) % STEPS.length];
  return { transform: `translate(${x}px, ${y}px)` };
}

/** Black, with the time and the weather. A tap anywhere brings the wall back. */
function NightScreen({ state, onWake }: { state: State; onWake: () => void }) {
  const weather = state.forecast && summariseWeather(state.forecast, state.now);
  return (
    <button
      type="button"
      aria-label={`${time(state.now)}. Wake the screen`}
      onClick={onWake}
      className="fixed inset-0 z-[70] grid size-full animate-fade [animation-duration:1s]! cursor-default place-items-center bg-black text-neutral-500"
    >
      <span className="grid justify-items-center gap-6" style={getPixelShift(state.now)}>
        <span className="text-[min(26vw,38vh)] leading-none tabular-nums">{time(state.now)}</span>
        {weather && (
          <span className="text-2xl sm:text-[32px]">
            {weather.temperature}, {weather.word.toLowerCase()}
          </span>
        )}
      </span>
    </button>
  );
}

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
