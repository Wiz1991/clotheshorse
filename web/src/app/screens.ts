// Every screen is a file of its own, loaded when it is first opened.
import { type ComponentType, createElement, lazy, useState } from 'react';

interface ScreenProps {
  id: string;
  part: string;
}
type Screen = ComponentType<ScreenProps>;
type LoadedLater = Screen & {
  /** Resolves when it can be drawn at once. */
  load: () => Promise<unknown>;
  isLoaded: () => boolean;
};

function lazyScreen<Name extends string>(
  load: () => Promise<Record<Name, Screen>>,
  name: Name,
): LoadedLater {
  let loaded: Screen | undefined;
  const loadScreen = async () => {
    const file: Record<Name, Screen> | undefined = await load();
    if (!file) {
      // files gone: pwa.tsx reloads the page
      return new Promise<never>(() => {});
    }
    loaded = file[name];
    return { default: loaded };
  };
  const Waiting = lazy(loadScreen);
  /** `lazy` always waits for a moment, also for what is there. A page that slides in cannot be empty first. */
  const LazyScreen = (props: ScreenProps) => {
    const [Drawn] = useState(() => loaded ?? Waiting);
    return createElement(Drawn, props);
  };
  return Object.assign(LazyScreen, { load: loadScreen, isLoaded: () => !!loaded });
}

export const SCREENS: Record<string, LoadedLater> = {
  today: lazyScreen(() => import('../features/today/TodayScreen.tsx'), 'TodayScreen'),
  wall: lazyScreen(() => import('../features/wall/WallScreen.tsx'), 'WallScreen'),
  wardrobe: lazyScreen(() => import('../features/wardrobe/WardrobeScreen.tsx'), 'WardrobeScreen'),
  item: lazyScreen(() => import('../features/garment/GarmentScreen.tsx'), 'GarmentScreen'),
  add: lazyScreen(() => import('../features/add/AddScreen.tsx'), 'AddScreen'),
  laundry: lazyScreen(() => import('../features/laundry/LaundryScreen.tsx'), 'LaundryScreen'),
  plan: lazyScreen(() => import('../features/planning/PlanScreen.tsx'), 'PlanScreen'),
  trip: lazyScreen(() => import('../features/planning/TripScreen.tsx'), 'TripScreen'),
  tryon: lazyScreen(() => import('../features/try-on/TryOnScreen.tsx'), 'TryOnScreen'),
  you: lazyScreen(() => import('../features/you/YouScreen.tsx'), 'YouScreen'),
  welcome: lazyScreen(() => import('../features/welcome/WelcomeScreen.tsx'), 'WelcomeScreen'),
};
