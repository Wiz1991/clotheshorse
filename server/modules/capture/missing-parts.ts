// Taking the photo again would not help when a part of the app is missing. The person hears what is missing, the log how to get it.
import type { Dresser } from '../../core/context.ts';

export const MISSING = {
  label: 'Label reading is not installed',
  cut: 'Background removal is not installed',
};
/** The sentence for the person. */
export type SayMissing = (part: keyof typeof MISSING) => string;

export function missingParts({ log }: Dresser): SayMissing {
  const logged = new Set<string>();
  return part => {
    if (!logged.has(part)) {
      logged.add(part);
      log.warn(`${MISSING[part]}. Run: npm run models`);
    }
    return MISSING[part];
  };
}
