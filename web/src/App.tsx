import { type ComponentType, lazy, Suspense, useEffect } from 'react';
import type { State } from '../../shared/types.ts';
import { AppHeader, BottomTabs } from './app/AppBars.tsx';
import { Toast } from './app/Toast.tsx';
import { TABS } from './app/tabs.ts';
import { useSession } from './app/use-session.ts';
import { LoadingPage } from './components/LoadingPage.tsx';
import { ServerDown } from './components/ServerDown.tsx';
import { Spinner } from './components/ui/Spinner.tsx';
import { AssistantHost } from './features/assistant/AssistantButtons.tsx';
import { SignInScreen } from './features/sign-in/SignInScreen.tsx';
import { cn } from './lib/cn.ts';
import { InstallBar, offerInstall } from './lib/install.tsx';
import { UpdateBar } from './lib/pwa.tsx';
import { moved, useRoute } from './lib/route.ts';
import { AppProvider, useApp } from './lib/store.tsx';
import { useWide } from './lib/wide.ts';

type Screen = ComponentType<{ id: string; part: string }>;

function lazyScreen<Name extends string>(load: () => Promise<Record<Name, Screen>>, name: Name) {
  return lazy(async () => {
    const file: Record<Name, Screen> | undefined = await load();
    if (!file) {
      // files gone: pwa.tsx reloads the page
      return new Promise<never>(() => {});
    }
    return { default: file[name] };
  });
}

const SCREENS: Record<string, Screen> = {
  today: lazyScreen(() => import('./features/today/TodayScreen.tsx'), 'TodayScreen'),
  wall: lazyScreen(() => import('./features/wall/WallScreen.tsx'), 'WallScreen'),
  wardrobe: lazyScreen(() => import('./features/wardrobe/WardrobeScreen.tsx'), 'WardrobeScreen'),
  item: lazyScreen(() => import('./features/garment/GarmentScreen.tsx'), 'GarmentScreen'),
  add: lazyScreen(() => import('./features/add/AddScreen.tsx'), 'AddScreen'),
  laundry: lazyScreen(() => import('./features/laundry/LaundryScreen.tsx'), 'LaundryScreen'),
  plan: lazyScreen(() => import('./features/planning/PlanScreen.tsx'), 'PlanScreen'),
  trip: lazyScreen(() => import('./features/planning/TripScreen.tsx'), 'TripScreen'),
  tryon: lazyScreen(() => import('./features/try-on/TryOnScreen.tsx'), 'TryOnScreen'),
  you: lazyScreen(() => import('./features/you/YouScreen.tsx'), 'YouScreen'),
  welcome: lazyScreen(() => import('./features/welcome/WelcomeScreen.tsx'), 'WelcomeScreen'),
};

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
  const title = screen === 'you' ? 'You' : (tab?.title ?? 'Dresser');
  return screen === 'wall' ? title : `${title} · Dresser`;
}

/** Another place starts at the top. */
function usePlaceStart(screen: string, id: string) {
  const isWide = useWide();
  // the list stays where it is while pieces open beside it
  const keepsScroll = screen === 'plan' || (screen === 'add' && isWide);
  const place = keepsScroll ? screen : screen + id;
  useEffect(() => {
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
  const { s: state, toast, offline } = useApp();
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
      {offline && !isWall && (
        <div
          className="border-b px-4 py-1.5 text-center text-[13px] text-muted-foreground"
          role="status"
        >
          Offline
        </div>
      )}
      <main
        id="view"
        className={cn(
          `v-${name}`,
          hasBars && 'max-lg:pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))]',
        )}
      >
        <Suspense fallback={<Waiting />}>
          <CurrentScreen
            key={SCREENS_THAT_STAY.includes(name) ? name : route.name + route.id}
            id={route.id}
            part={route.part}
          />
        </Suspense>
      </main>
      {hasBars && <BottomTabs screen={name} />}
      <Toast screen={name} />
      {hasBars && <AssistantHost />}
      {!toast && !isWall && <UpdateBar />}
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
  if (error) {
    return <ServerDown onRetry={check} />;
  }
  const firstPicture = route.name === 'today' ? <LoadingPage /> : <Waiting />;
  if (!session) {
    return firstPicture;
  }
  if (!session.role) {
    return <SignInScreen hasGoogle={session.google} hasOwner={session.owner} onSignedIn={check} />;
  }
  return (
    <AppProvider key={visit} loading={firstPicture}>
      <Shell />
    </AppProvider>
  );
}
