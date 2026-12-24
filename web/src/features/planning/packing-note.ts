import type { Item } from '../../../../shared/types.ts';
import { wornNote } from '../../lib/words.ts';
import type { Note } from './outfit-note.ts';
import { describeAvailability, isDueSoon } from './plan-words.ts';
import type { TripView } from './use-trip.ts';

const BULKY_TYPES = ['coat', 'jacket', 'boot', 'hoodie'];
const KNIT_TYPES = ['knit', 'cardigan'];
const THICK_TEXTURES = ['cable', 'waffle', 'fleece'];

/** Worn on the way instead of packed: it takes a third of a cabin bag by itself. */
const isBulky = ({ type, texture }: Item) =>
  BULKY_TYPES.includes(type) || (KNIT_TYPES.includes(type) && THICK_TEXTURES.includes(texture));

/** Beside a garment on the packing list: what is in the way of packing it, else why it is there. */
export function getPackingNote(item: Item, view: TripView): Note {
  const { suitcase, state, now, isPlanned, isPacked, getAvailability } = view;
  if (isPlanned && !isPacked(item)) {
    const availability = getAvailability(item);
    const { k: answer, by } = availability;
    const text = describeAvailability(availability, item);
    if (text) {
      return { text, isUrgent: answer === 'no' || (answer === 'wash' && isDueSoon(by!, now)) };
    }
  }
  const firstOutfit = suitcase.packing.days[0]?.outfit;
  if (isBulky(item) && firstOutfit?.ids.includes(item.id)) {
    return { text: 'Wear to travel' };
  }
  return { text: suitcase.addedIds.has(item.id) ? 'Added' : wornNote(item, state) };
}
