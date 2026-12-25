// The sample wardrobe (shared/sample.ts), by what the things in it are.
import { SAMPLE } from '../../fixtures/sample-clothes.ts';

export const CLOTHES = {
  ...SAMPLE,
  stripedTee: 's3',
  rollNeck: 's6',
  cableJumper: 's8',
  waffleJumper: 's9',
  hoodie: 's10',
} as const;

/** The names of what is on at home at the start. */
export const SWEATPANTS = 'Loopback sweatpants';
export const OLD_TEE = 'Old washed tee';

/** "Office day", tomorrow at nine. */
export const OFFICE_DAY = 'sample-p1';
/** Four days in Lisbon. */
export const LISBON_TRIP = 'sample-t1';
