// The five ways into the wardrobe, in the order they are drawn.
import type { IconName } from '../../components/ui/Icon.tsx';

export interface Way {
  id: 'photos' | 'barcode' | 'link' | 'receipt' | 'email';
  icon: IconName;
  name: string;
  /** Where there is room for one word only. */
  shortName?: string;
}

export const PHOTOS: Way = { id: 'photos', icon: 'camera', name: 'Photos' };
export const OTHER_WAYS: Way[] = [
  { id: 'barcode', icon: 'code', name: 'Barcode' },
  { id: 'link', icon: 'link', name: 'Shop link' },
  { id: 'receipt', icon: 'receipt', name: 'Receipt' },
  { id: 'email', icon: 'mail', name: 'Order emails', shortName: 'Emails' },
];
export const WAYS = [PHOTOS, ...OTHER_WAYS];

/** Older links that are still around. */
const OLD_IDS: Record<string, Way['id']> = { code: 'barcode', orders: 'email' };

export const findWay = (id: string) => WAYS.find(way => way.id === (OLD_IDS[id] ?? id));
