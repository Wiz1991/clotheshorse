import { Toast } from '@base-ui/react/toast';
import { Suspense, useEffect, useLayoutEffect } from 'react';
import type { State } from '../../shared/types.ts';
import { AppHeader, BottomTabs } from './app/AppBars.tsx';
import { ScreenError } from './app/ScreenError.tsx';
import { SCREENS } from './app/screens.ts';
import { TABS } from './app/tabs.ts';
import { useSession } from './app/use-session.ts';
import { Logo } from './components/Logo.tsx';
import { ServerDown } from './components/ServerDown.tsx';
import { Icon } from './components/ui/Icon.tsx';
import { Spinner } from './components/ui/Spinner.tsx';
import { AssistantHost } from './features/assistant/AssistantButtons.tsx';
import { SignInScreen } from './features/sign-in/SignInScreen.tsx';
import { cn } from './lib/cn.ts';
import { InstallBar, offerInstall } from './lib/install.tsx';
import { Reveal } from './lib/motion/moving.tsx';
import { UpdateBar } from './lib/pwa.tsx';
import { moved, useRoute } from './lib/route.ts';
import { AppProvider, toasts, useApp } from './lib/store.tsx';
import { useWide } from './lib/wide.ts';

/** Over the bar at the top, or under it, so it never covers the piece that is dealt with next. On a laptop at the bottom. Over an open sheet of a phone always at the very top: the sheet leaves that free. */
const TOAST_PLACES = {
  // between the clock and the wash, or beside the clock on an upright screen and on a phone, where a tap on the clock opens a page
  wall: 'top-[calc(.75rem+env(safe-area-inset-top,0px))] max-sm:right-2 max-sm:left-auto max-sm:w-auto max-sm:max-w-[calc(100vw-11rem)] max-sm:translate-x-0 sm:gap-6 sm:pl-6 sm:text-xl sm:[&_button]:h-14 sm:[&_button]:px-5 sm:landscape:top-[30%] sm:landscape:right-6 sm:landscape:left-auto sm:landscape:translate-x-0',
  bar: 'max-lg:top-[calc(2px+env(safe-area-inset-top,0px))] lg:bottom-[calc(1.5rem+var(--dock,0px))] lg:[--from:50%]',
  underBar:
    'max-lg:top-[calc(3.75rem+env(safe-area-inset-top,0px))] lg:bottom-[calc(1.5rem+var(--dock,0px))] lg:[--from:50%]',
};

/** These have buttons in the bar at the top, which must stay free. */
const SCREENS_WITH_BUTTONS = ['welcome', 'item', 'add', 'laundry', 'plan', 'trip', 'tryon', 'you'];

function findPlace(screen: string): keyof typeof TOAST_PLACES {
  if (screen === 'wall') {
    return 'wall';
  }
  return SCREENS_WITH_BUTTONS.includes(screen) ? 'underBar' : 'bar';
}

/** What was just done, with Undo, or what went wrong. */
function Toasts({ screen }: { screen: string }) {
  const { undo } = useApp();
  const { toasts } = Toast.useToastManager<{ undo?: string }>();
  return (
    <Toast.Portal>
      <Toast.Viewport>
        {toasts.map(toast => (
          <Toast.Root
            key={toast.id}
            id={toast.transitionStatus === 'ending' ? undefined : 'toast'}
            toast={toast}
            // not a dialog: it asks for nothing
            role="group"
            aria-modal={undefined}
            swipeDirection="up"
            className={cn(
              'fixed left-1/2 z-[60] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-4 rounded-md bg-foreground py-1 pr-1 pl-4 text-sm text-background [--from:-150%] [transform:translateY(var(--toast-swipe-movement-y,0px))] [transition:transform_var(--move-time)_var(--move),opacity_var(--move-time)_var(--move),top_var(--move-time)_var(--move)] data-ending-style:[transform:translateY(var(--from))] data-ending-style:opacity-0 data-starting-style:[transform:translateY(var(--from))] data-starting-style:opacity-0 data-swiping:transition-none data-[type=bad]:bg-destructive data-[type=bad]:text-white dark:data-[type=bad]:text-black max-sm:w-[calc(100vw-1rem)] max-sm:max-w-none max-sm:justify-between max-sm:in-[body:has([data-slot=sheet])]:top-[calc(2px+env(safe-area-inset-top,0px))]!',
              TOAST_PLACES[findPlace(screen)],
            )}
          >
            <Toast.Title render={<span />} />
            {toast.data?.undo ? (
              <button className={TOAST_BUTTON} onClick={() => undo(toast.data!.undo!)}>
                Undo
              </button>
            ) : (
              <Toast.Close className={TOAST_BUTTON} aria-label="Dismiss">
                <Icon name="close" size={16} />
              </Toast.Close>
            )}
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}
const TOAST_BUTTON =
  'h-11 press px-3 font-medium underline-offset-4 hover:underline lg:pointer-fine:h-9';

// The shape of the page while the wardrobe is on its way, so that nothing jumps when it comes.

const Block = ({ className }: { className: string }) => (
  <div className={cn('animate-pulse bg-accent', className)} />
);

const TILES = [1, 2, 3, 4, 5];
const TILES_ON_PHONE = 4;

const LoadingPage = () => (
  <div role="status" aria-label="Loading">
    <div className="border-b">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center px-4 lg:h-16 lg:px-8">
        <Logo size={30} />
      </div>
    </div>
    <div className="mx-auto grid max-w-[1440px] gap-10 px-4 pt-3 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-8 lg:pt-5">
      <div>
        <Block className="h-15 lg:h-11" />
        <div className="mt-3 grid grid-cols-2 gap-2 lg:mt-4 lg:grid-cols-3 lg:gap-y-14">
          {TILES.map(tile => (
            <Block
              key={tile}
              className={cn('aspect-square', tile > TILES_ON_PHONE && 'max-lg:hidden')}
            />
          ))}
        </div>
      </div>
      <div className="grid content-start gap-4 max-lg:hidden">
        <Block className="h-11" />
        <Block className="h-5 w-3/5" />
        <Block className="h-30" />
        <Block className="h-30" />
      </div>
    </div>
  </div>
);

/** One line under the bar at the top while there is no connection, or while something did not get to the server. */
function OfflineLine() {
  const { offline: isOffline, waiting } = useApp();
  const parts = [isOffline && 'Offline', waiting > 0 && `${waiting} to send`].filter(Boolean);
  return (
    <Reveal>
      {parts.length > 0 && (
        <div
          id="offline"
          className="border-b px-4 py-1.5 text-center text-[13px] text-muted-foreground"
          role="status"
        >
          {parts.join(' · ')}
        </div>
      )}
    </Reveal>
  );
}

function chooseScreen(wanted: string, state: State) {
  if (state.role === 'tablet') {
    return 'wall';
  }
  if (!Object.hasOwn(SCREENS, wanted)) {
    return 'today';
  }
  const isNew = !state.settings.onboarded && !state.items.length;
  return isNew && wanted === 'today' ? 'welcome' : wanted;
}

/** A link to an event opens it in the list that is already there, and the views of one screen stay in place. */
const SCREENS_THAT_STAY = ['plan', 'wardrobe', 'you', 'add'];

function getTitle(screen: string) {
  const tab = TABS.find(({ name }) => name === screen);
  const title = screen === 'you' ? 'You' : (tab?.title ?? 'Komoda');
  return screen === 'wall' ? title : `${title} · Komoda`;
}

/** Another place starts at the top. */
function usePlaceStart(screen: string, id: string) {
  const isWide = useWide();
  // the list stays where it is while pieces open beside it
  const keepsScroll = screen === 'plan' || (screen === 'add' && isWide);
  const place = keepsScroll ? screen : screen + id;
  // before the page puts back how far it was scrolled
  useLayoutEffect(() => {
    scrollTo(0, 0);
    document.title = getTitle(screen);
  }, [place]);
}

/** Replaces an address of an older version, so that it is not the one that gets kept. */
function useCurrentAddress() {
  useEffect(() => {
    const address = location.hash.slice(1);
    const current = moved(address);
    if (current !== address) {
      history.replaceState(history.state, '', `#${current}`);
    }
  });
}

function Shell() {
  const { s: state } = useApp();
  const isTold = Toast.useToastManager().toasts.length > 0;
  const route = useRoute();
  const isTablet = state.role === 'tablet';
  const name = chooseScreen(route.name, state);
  const CurrentScreen = SCREENS[name];
  const isWall = name === 'wall';
  const hasBars = !isWall && name !== 'welcome';
  usePlaceStart(name, route.id);
  useCurrentAddress();
  useEffect(() => {
    if (!isTablet) {
      offerInstall();
    }
  }, [isTablet]);
  return (
    <>
      {hasBars && <AppHeader screen={name} />}
      {!isWall && <OfflineLine />}
      <main
        id="view"
        className={cn(
          `v-${name}`,
          hasBars && 'max-lg:pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))]',
        )}
      >
        <Suspense fallback={<Waiting />}>
          <ScreenError address={`${name}-${route.id}/${route.part}`} reloadsItself={isWall}>
            <CurrentScreen
              key={SCREENS_THAT_STAY.includes(name) ? name : route.name + route.id}
              id={route.id}
              part={route.part}
            />
          </ScreenError>
        </Suspense>
      </main>
      {hasBars && <BottomTabs screen={name} />}
      <Toasts screen={name} />
      {hasBars && <AssistantHost />}
      {!isTold && !isWall && <UpdateBar />}
      {hasBars && <InstallBar />}
    </>
  );
}

const Waiting = () => (
  <div className="grid min-h-[60vh] place-content-center">
    <Spinner />
  </div>
);

export function App() {
  const { session, error, visit, check } = useSession();
  const route = useRoute();
  if (error && !session) {
    return <ServerDown onRetry={check} />;
  }
  const firstPicture = route.name === 'today' ? <LoadingPage /> : <Waiting />;
  if (!session) {
    return firstPicture;
  }
  if (!session.role) {
    return <SignInScreen session={session} onSignedIn={check} />;
  }
  return (
    <AppProvider key={visit} loading={firstPicture}>
      <Toast.Provider toastManager={toasts}>
        <Shell />
      </Toast.Provider>
    </AppProvider>
  );
}
