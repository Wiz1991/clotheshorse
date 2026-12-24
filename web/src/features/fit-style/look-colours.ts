import { EYES, HAIRS, nearest, SKINS } from '../../../../shared/stylist.ts';
import type { Build } from '../../../../shared/types.ts';

type NamedColour = [name: string, hex: string];

export const BUILDS: [Build, string][] = [
  ['slim', 'Slim'],
  ['average', 'Average'],
  ['athletic', 'Athletic'],
  ['broad', 'Broad'],
  ['full', 'Full'],
];
const SKIN_NAMES = [
  'Very fair',
  'Fair',
  'Fair, warm',
  'Light',
  'Light, golden',
  'Medium',
  'Tan',
  'Brown',
  'Dark brown',
  'Very dark',
];
export const SKIN_COLOURS: NamedColour[] = SKINS.map((hex, index) => [SKIN_NAMES[index], hex]);
export const HAIR_COLOURS: NamedColour[] = HAIRS;
export const EYE_COLOURS: NamedColour[] = EYES;

/** The name of the closest colour in the list. */
export const nameColour = (hex: string, colours: NamedColour[]) =>
  nearest(hex, colours, ([, colour]) => colour)[0];
