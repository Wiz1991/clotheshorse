import { slot } from '../../../../shared/logic.ts';
import type { GarmentFit, GarmentType } from '../../../../shared/types.ts';

export type FlatKey = keyof GarmentFit;
export interface FlatPart {
  k: FlatKey;
  label: string;
  how: string;
  /** a flat width that is saved as a full circumference */
  twice?: boolean;
}

const WAIST: FlatPart = {
  k: 'waist',
  label: 'Waist',
  how: 'Across the waistband, closed.',
  twice: true,
};
const HIPS: FlatPart = {
  k: 'hip',
  label: 'Hips',
  how: 'Across the seat, at the bottom of the fly.',
  twice: true,
};
const CHEST: FlatPart = { k: 'chest', label: 'Chest', how: 'Armpit to armpit.' };
const SHOULDERS: FlatPart = {
  k: 'shoulder',
  label: 'Shoulders',
  how: 'Seam to seam, across the back.',
};
const LENGTH: FlatPart = {
  k: 'length',
  label: 'Length',
  how: 'From the top of the shoulder by the collar to the hem.',
};
const SLEEVE: FlatPart = {
  k: 'sleeve',
  label: 'Sleeve',
  how: 'Shoulder seam to the end of the cuff.',
};
const RISE: FlatPart = {
  k: 'rise',
  label: 'Rise',
  how: 'Crotch seam to the top of the waistband.',
};
const INSEAM: FlatPart = { k: 'inseam', label: 'Inside leg', how: 'Crotch seam to the hem.' };
const LEG_HEM: FlatPart = { k: 'hem', label: 'Hem', how: 'Across the bottom of one leg.' };
const WHOLE_HEM: FlatPart = { ...LEG_HEM, how: 'Across the bottom.' };

const SPECIAL_TYPES: Partial<Record<GarmentType, FlatPart[]>> = {
  skirt: [WAIST, HIPS, { ...LENGTH, how: 'Waistband to hem.' }, WHOLE_HEM],
  dress: [
    CHEST,
    SHOULDERS,
    LENGTH,
    { ...WAIST, how: 'Across the narrowest part.' },
    { ...HIPS, how: 'Across the widest part of the seat.' },
    SLEEVE,
    WHOLE_HEM,
  ],
  jumpsuit: [CHEST, SHOULDERS, SLEEVE, { ...WAIST, how: 'Across the waist seam.' }, HIPS, INSEAM],
  gilet: [CHEST, SHOULDERS, LENGTH],
};

/** What to measure on each kind of garment, laid flat and closed. */
export function listFlatParts(type: GarmentType): FlatPart[] {
  const special = SPECIAL_TYPES[type];
  if (special) {
    return special;
  }
  switch (slot({ type })) {
    case 'bottom':
      return [WAIST, HIPS, RISE, INSEAM, LEG_HEM];
    case 'top':
    case 'mid':
    case 'outer':
      return [CHEST, SHOULDERS, LENGTH, SLEEVE];
    default:
      return [];
  }
}
