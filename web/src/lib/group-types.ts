import { SLOT_NAMES, TYPES } from '../../../shared/clothes/kinds.ts';
import type { GarmentType, Slot } from '../../../shared/types.ts';

/** The types of these parts of an outfit with their names, under the name of the part. */
export const groupTypes = (slots: readonly Slot[]) =>
  slots.map(slot => {
    const types = (Object.keys(TYPES) as GarmentType[]).filter(type => TYPES[type].slot === slot);
    return [SLOT_NAMES[slot], types.map(type => [type, TYPES[type].label] as const)] as const;
  });
