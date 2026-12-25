// Every screen is a file of its own, loaded when it is first opened.
import { type LoadedLater, loadLater } from '../lib/load-later.ts';

interface ScreenProps {
  id: string;
  part: string;
}

export const SCREENS: Record<string, LoadedLater<ScreenProps>> = {
  today: loadLater(() => import('../features/today/TodayScreen.tsx'), 'TodayScreen'),
  wall: loadLater(() => import('../features/wall/WallScreen.tsx'), 'WallScreen'),
  wardrobe: loadLater(() => import('../features/wardrobe/WardrobeScreen.tsx'), 'WardrobeScreen'),
  item: loadLater(() => import('../features/garment/GarmentScreen.tsx'), 'GarmentScreen'),
  add: loadLater(() => import('../features/add/AddScreen.tsx'), 'AddScreen'),
  laundry: loadLater(() => import('../features/laundry/LaundryScreen.tsx'), 'LaundryScreen'),
  plan: loadLater(() => import('../features/planning/PlanScreen.tsx'), 'PlanScreen'),
  trip: loadLater(() => import('../features/planning/TripScreen.tsx'), 'TripScreen'),
  tryon: loadLater(() => import('../features/try-on/TryOnScreen.tsx'), 'TryOnScreen'),
  you: loadLater(() => import('../features/you/YouScreen.tsx'), 'YouScreen'),
  welcome: loadLater(() => import('../features/welcome/WelcomeScreen.tsx'), 'WelcomeScreen'),
};
