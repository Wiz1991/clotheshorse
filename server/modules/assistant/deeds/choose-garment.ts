// Which garment somebody means by a few words.
import { find } from '../../../../shared/find.ts';
import type { State } from '../../../../shared/types.ts';
import type { Deed } from './deed.ts';

/** A garment as somebody said it, with the ids a model takes it for, best first. */
export interface Piece {
  words: string;
  ids?: string[];
}
/** One garment for sure, or several that could be meant. */
export type Choice = { id: string } | { ids: string[] };

/** "it", "this one": whatever is being talked about. */
const POINTS = /^(?:it|this|that|them|these|those|(?:this|that) (?:one|thing|piece)|these ones)$/i;
const MOST_CANDIDATES = 6;
/** Undo is one tap, but nobody checks what they believe is done. These are only done when it is certain which piece is meant. */
export const needsCertainty = (deed: Deed) =>
  deed.do === 'delete' || (deed.do === 'set' && !!deed.home);

/** Null when nothing in the wardrobe fits. `about`: what the conversation is about. */
export function chooseGarment(
  state: State,
  piece: Piece,
  deed: Deed,
  about?: string,
): Choice | null {
  const isOwned = (id: string) => state.items.some(item => item.id === id);
  const words = piece.words.trim();
  const topic = about && isOwned(about) ? about : null;
  if (topic && POINTS.test(words)) {
    return { id: topic };
  }
  const isForHome = deed.do === 'wear' && deed.home;
  const found = find(words, state.items, isForHome ? { home: state.settings.homeSet } : {});
  const hits = found.hits.map(hit => hit.item.id);
  const suggested = [...new Set((piece.ids ?? []).filter(isOwned))];
  const isTopicMeant = !!topic && hits.includes(topic);
  const mayGuess = !needsCertainty(deed);

  // it was just talked about, and the words fit
  if (isTopicMeant && mayGuess && suggested.every(id => id === topic)) {
    return { id: topic };
  }
  if (found.sure && (!suggested.length || suggested[0] === hits[0])) {
    return { id: hits[0] };
  }
  // a model may understand words the finder cannot explain ("the Nirvana one"), but it does not get to choose between pieces that fit the words equally well, nor to delete on a hunch
  const isUnexplained = !found.sure && (!hits.length || found.missed.length > 0);
  if (suggested.length === 1 && mayGuess && isUnexplained) {
    return { id: suggested[0] };
  }
  const candidates = [...new Set([...(isTopicMeant ? [topic] : []), ...suggested, ...hits])];
  return candidates.length ? { ids: candidates.slice(0, MOST_CANDIDATES) } : null;
}
