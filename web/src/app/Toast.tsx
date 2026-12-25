import { cva } from 'class-variance-authority';
import { useRef } from 'react';
import { Icon } from '../components/ui/Icon.tsx';
import { fadeAway } from '../lib/motion/leave.ts';
import { isCalm, play } from '../lib/motion/play.ts';
import { SPRINGS } from '../lib/motion/spring.ts';
import { type Leaving, useLeaving } from '../lib/motion/use-leaving.ts';
import { useSwipeAway } from '../lib/motion/use-swipe-away.ts';
import { useApp } from '../lib/store.tsx';

type Shown = NonNullable<ReturnType<typeof useApp>['toast']>;

// not joined with `cn`: the classes stay as they were, some of them on purpose twice
const toastBox = cva(
  'pointer-events-auto max-sm:in-[body:has([data-slot=dialog-content])]:top-[calc(2px+env(safe-area-inset-top,0px))]! animate-toast [--from:-150%] fixed left-1/2 z-[60] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-4 rounded-md transition-[top] duration-(--move-time) ease-(--move) motion-reduce:transition-none max-sm:w-[calc(100vw-1rem)] max-sm:max-w-none max-sm:justify-between py-1 pr-1 pl-4 text-sm',
  {
    variants: {
      // over an open sheet of a phone it always stands at the very top: the sheet leaves that free, and has its title and Close below. When the sheet goes, it slides to its place
      // `bar` and `underBar`: over the bar at the top, so it never covers the piece that is dealt with next
      place: {
        // between the clock and the wash, or beside the clock on an upright screen and on a phone, where a tap on the clock opens a page
        wall: 'top-[calc(.75rem+env(safe-area-inset-top,0px))] max-sm:right-2 max-sm:left-auto max-sm:w-auto max-sm:max-w-[calc(100vw-11rem)] max-sm:translate-x-0 sm:gap-6 sm:pl-6 sm:text-xl sm:[&_button]:h-14 sm:[&_button]:px-5 sm:landscape:top-[30%] sm:landscape:right-6 sm:landscape:left-auto sm:landscape:translate-x-0',
        bar: 'lg:[--from:50%] max-lg:top-[calc(2px+env(safe-area-inset-top,0px))] lg:bottom-[calc(1.5rem+var(--dock,0px))]',
        underBar:
          'lg:[--from:50%] max-lg:top-[calc(3.75rem+env(safe-area-inset-top,0px))] lg:bottom-[calc(1.5rem+var(--dock,0px))]',
      },
      isBad: {
        true: 'bg-destructive text-white dark:text-black',
        false: 'bg-foreground text-background',
      },
    },
  },
);

/** These have buttons in the bar at the top, which must stay free. */
const SCREENS_WITH_BUTTONS = ['welcome', 'item', 'add', 'laundry', 'plan', 'trip', 'tryon', 'you'];

function findPlace(screen: string) {
  if (screen === 'wall') {
    return 'wall';
  }
  return SCREENS_WITH_BUTTONS.includes(screen) ? 'underBar' : 'bar';
}

/** On a laptop it stands at the bottom, everywhere else at the top. */
const isAtTop = (element: Element) => element.getBoundingClientRect().top < innerHeight / 2;

/** Back over the edge it came from, or on the way it was pushed. */
function leaveEdge(element: HTMLElement, { transform, opacity, speed }: Leaving) {
  if (isCalm()) {
    return fadeAway(element, { opacity });
  }
  const way = isAtTop(element) ? -element.offsetHeight * 1.5 : element.offsetHeight / 2;
  const end = { opacity: 0, transform: `translateY(${way}px)` };
  return play(element, [{ transform, opacity }, end], SPRINGS.move, {
    speed: Math.max(0, speed / way),
    stays: true,
  });
}

/** What was just done, with Undo, or what went wrong. */
export function Toast({ screen }: { screen: string }) {
  const { toast } = useApp();
  return toast && <ToastBox key={toast.n} toast={toast} screen={screen} />;
}

function ToastBox({ toast, screen }: { toast: Shown; screen: string }) {
  const { undo, dismiss } = useApp();
  const box = useRef<HTMLDivElement>(null);
  useLeaving(box, leaveEdge);
  useSwipeAway(box, {
    toward: 'up',
    isOn: () => !!box.current && isAtTop(box.current),
    onAway: dismiss,
  });
  const canUndo = !!toast.undo;
  return (
    <div
      ref={box}
      id="toast"
      className={toastBox({ place: findPlace(screen), isBad: !!toast.bad })}
      role={toast.bad ? 'alert' : 'status'}
    >
      {toast.text}
      <button
        className="h-11 press px-3 font-medium underline-offset-4 hover:underline lg:pointer-fine:h-9"
        onClick={canUndo ? undo : dismiss}
        aria-label={canUndo ? undefined : 'Dismiss'}
      >
        {canUndo ? 'Undo' : <Icon name="close" size={16} />}
      </button>
    </div>
  );
}
