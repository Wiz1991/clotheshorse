// What a tablet on the wall gets to see. Anybody in the room can pick it up, so it gets no more than its screen needs.
import { dressAge, person } from '../../../shared/stylist.ts';
import type { Item, Look, Notice, Settings } from '../../../shared/types.ts';

/** The pictures of a garment that the screen on the wall shows. */
export const WALL_PHOTOS = ['front', 'back', 'flat', 'shop'];
/** Ages between which the stylist judges the same way. A tablet gets the band, never the age. */
const AGE_BANDS = [16, 21, 27, 31, 33];
const WALL_NOTICES: Notice['kind'][] = ['wash', 'plan', 'trip'];

/** How a garment looks, wears and washes. Not what it cost, where it came from or what was noted. */
export const itemForTablet = (item: Item): Item => ({
  ...without(item, ['price', 'currency', 'store', 'url', 'code', 'bought', 'notes', 'calls']),
  src: {},
  photos: Object.fromEntries(
    Object.entries(item.photos ?? {}).filter(
      ([name]) => WALL_PHOTOS.includes(name) || name === 'shown' || name === 'worn',
    ),
  ),
});

export const isNoticeForTablet = (notice: Notice) => WALL_NOTICES.includes(notice.kind);

export const settingsForTablet = (settings: Settings, items: Item[]): Settings => ({
  ...settings,
  calendars: [],
  body: {},
  look: lookForTablet(items, settings),
  ntfy: undefined,
  mailShops: [],
  shops: [],
  sizes: {},
  budget: undefined,
});

/** The conclusions of the stylist without what they were drawn from. */
function lookForTablet(items: Item[], settings: Settings): Look {
  const wearer = person(items, settings);
  const age = dressAge(wearer);
  return {
    ...without(settings.look, ['note', 'born', 'src', 'seems', 'build', 'liked', 'board']),
    derived: { shape: wearer.shape, ...(age && { age: ageBand(age) }) },
  };
}

const ageBand = (age: number) => AGE_BANDS.findLast(from => from <= age) ?? AGE_BANDS[0];

function without<T extends object, K extends keyof T>(thing: T, names: K[]): Omit<T, K> {
  const rest = { ...thing };
  for (const name of names) {
    delete rest[name];
  }
  return rest;
}
