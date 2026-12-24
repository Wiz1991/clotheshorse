// "I'm wearing the grey sweatpants with the rock t-shirt", "I just ruined the green shirt", "wash the darks": what somebody wants done with their clothes, read by rules. For a deployment without AI, and it claims nothing it did not understand.
import { readLaundry } from './language/laundry-orders.ts';
import { readChange, readFate, readQuestion } from './language/piece-orders.ts';
import type { Reader } from './language/sentence.ts';
import { readNew, readWearing } from './language/wearing-orders.ts';

/** What can be done to garments. The server carries it out (modules/assistant/deeds.ts), for a model and for the rules alike. */
export type Deed =
  | {
      do: 'wear';
      /** at home, or going out. Not set: nobody said */
      home?: boolean;
      style?: string;
      /** on top of what is on */
      more?: boolean;
    }
  | { do: 'put'; to: 'again' | 'worn' | 'basket' | 'washing' | 'clean' }
  | { do: 'away'; to: 'away' | 'repair' | 'ready' }
  | { do: 'delete' }
  /** outfits that go with it. Changes nothing */
  | { do: 'with'; style?: string }
  | {
      do: 'set';
      /** only for at home from now on */
      home?: boolean;
      fits?: Fits;
      name?: string;
      size?: string;
      note?: string;
      tag?: string;
      untag?: string;
      /** what the person calls it, and a name they no longer use */
      call?: string;
      uncall?: string;
      look?: string;
      /** the style it belongs to, in their words */
      style?: string;
    };
export type Fits = 'good' | 'snug' | 'small' | 'loose' | 'big';
/** `pieces`: the words for each garment. `load`: a whole load, "the darks". `ask`: a question about today or about what goes with something. */
export interface Order {
  deed?: Deed;
  pieces: string[];
  load?: 'dark' | 'light' | 'delicate' | 'wool' | 'all';
  add?: string;
  ask?: 'worn' | 'weather' | 'with';
}

/** "it", "this one": whatever is being talked about. */
export const POINTS =
  /^(?:it|this|that|them|these|those|(?:this|that) (?:one|thing|piece)|these ones)$/i;
const LINK = /https?:\/\/\S+/i;
const LONGEST_ADDED = 500;
const GREETING =
  /^(?:(?:hey|hi|hello|oh|ok|okay|so|well|um|uh|please|also|and|then|listen|dresser)\b[\s,!.]*)+/i;

/** In this order, because the first that understands a sentence wins: "I got the coat back" is no new coat. */
const READERS: Reader[] = [readQuestion, readFate, readChange, readLaundry, readWearing, readNew];
/** What a sentence asks to be done, or null when no rule understands it. */
export function order(written: string): Order | null {
  const text = written.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  if (LINK.test(text)) {
    return { pieces: [], add: text.slice(0, LONGEST_ADDED) };
  }
  const sentence = text.replace(GREETING, '').replace(/[\s.!]+$/, '');
  for (const read of READERS) {
    const understood = read(sentence);
    if (understood) {
      return understood;
    }
  }
  return null;
}
