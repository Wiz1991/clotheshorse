import { cva } from 'class-variance-authority';
import { Icon } from '../components/ui/Icon.tsx';
import { useApp } from '../lib/store.tsx';

// not joined with `cn`: the classes stay as they were, some of them on purpose twice
const toastBox = cva(
  'pointer-events-auto fixed left-1/2 z-[60] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-4 rounded-md max-sm:w-[calc(100vw-1rem)] max-sm:max-w-none max-sm:justify-between py-1 pr-1 pl-4 text-sm',
  {
    variants: {
      // `bar` and `underBar`: over the bar at the top, so it never covers the piece that is dealt with next
      place: {
        // between the clock and the wash, or beside the clock on an upright screen and on a phone, where a tap on the clock opens a page
        wall: 'top-[calc(.75rem+env(safe-area-inset-top,0px))] max-sm:right-2 max-sm:left-auto max-sm:w-auto max-sm:max-w-[calc(100vw-11rem)] max-sm:translate-x-0 sm:gap-6 sm:pl-6 sm:text-xl sm:[&_button]:h-14 sm:[&_button]:px-5 sm:landscape:top-[30%] sm:landscape:right-6 sm:landscape:left-auto sm:landscape:translate-x-0',
        bar: 'max-lg:top-[calc(2px+env(safe-area-inset-top,0px))] lg:bottom-[calc(1.5rem+var(--dock,0px))]',
        underBar:
          'max-lg:top-[calc(3.75rem+env(safe-area-inset-top,0px))] lg:bottom-[calc(1.5rem+var(--dock,0px))]',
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

/** What was just done, with Undo, or what went wrong. */
export function Toast({ screen }: { screen: string }) {
  const { toast, undo, dismiss } = useApp();
  if (!toast) {
    return null;
  }
  const canUndo = !!toast.undo;
  return (
    <div
      id="toast"
      className={toastBox({ place: findPlace(screen), isBad: !!toast.bad })}
      role={toast.bad ? 'alert' : 'status'}
      key={toast.n}
    >
      {toast.text}
      <button
        className="h-11 px-3 font-medium underline-offset-4 hover:underline lg:pointer-fine:h-9"
        onClick={canUndo ? undo : dismiss}
        aria-label={canUndo ? undefined : 'Dismiss'}
      >
        {canUndo ? 'Undo' : <Icon name="close" size={16} />}
      </button>
    </div>
  );
}
