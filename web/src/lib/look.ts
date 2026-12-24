import type { Build, Look } from '../../../shared/types.ts';
import { EYES, HAIRS, SKINS, nearest } from '../../../shared/stylist.ts';
import { useApp } from './store.tsx';

type Patch = { [Part in keyof Look]?: Look[Part] | null };
type Named = [name: string, hex: string];

export const BUILDS: [Build, string][] = [['slim', 'Slim'], ['average', 'Average'], ['athletic', 'Athletic'], ['broad', 'Broad'], ['full', 'Full']];
const SKIN_NAMES = ['Very fair', 'Fair', 'Fair, warm', 'Light', 'Light, golden', 'Medium', 'Tan', 'Brown', 'Dark brown', 'Very dark'];
export const SKIN_COLOURS: Named[] = SKINS.map((hex, index) => [SKIN_NAMES[index], hex]);
export const HAIR_COLOURS: Named[] = HAIRS;
export const EYE_COLOURS: Named[] = EYES;

export const colourName = (hex: string, list: Named[]) => nearest(hex, list, ([, colour]) => colour)[0];

/** What is known about how the person looks, and a way to change parts of it. */
export function useLook() {
  const { s, act } = useApp();
  return { look: s.settings.look, save: (look: Patch, text = 'Saved') => act('PATCH', '/api/settings', { look }, text) };
}
