// People with a look and a build, for tests of the stylist. They own the sample wardrobe unless a test says otherwise.
import { sample } from '../../shared/sample.ts';
import { person } from '../../shared/stylist.ts';
import type { Item, Settings } from '../../shared/types.ts';
import { someSettings } from './state.ts';
import { NOW } from './wardrobe.ts';

export const SAMPLE_CLOTHES = sample(NOW).items;

export const SLIM_BODY = { height: 183, chest: 92, waist: 76, hip: 94 };
export const SHORT_BODY = { height: 165, chest: 96, waist: 80, hip: 96, inseam: 73 };
export const FULL_BODY = { height: 178, chest: 116, waist: 108, hip: 112 };

export interface Profile extends Pick<Partial<Settings>, 'look' | 'body'> {
  items?: Item[];
}
/** The settings and clothes of somebody, and what the stylist makes of them. */
export const aProfile = ({ items = SAMPLE_CLOTHES, ...details }: Profile = {}) => {
  const settings = someSettings({ dept: 'men', ...details });
  return { settings, items, person: person(items, settings, 2026) };
};
/** Only what the stylist makes of them. */
export const aPerson = (profile: Profile = {}) => aProfile(profile).person;
