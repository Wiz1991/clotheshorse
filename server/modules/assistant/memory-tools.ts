// Remembering and forgetting in the conversation. Only what the person says themselves is kept, never something a tool, a shop page or a calendar said.
import { z } from 'zod';
import { Fail, id } from '../../core/store.ts';
import { addMemory, deleteMemory, LONGEST_MEMORY } from './memory.ts';
import { type Kit, make, nil, text } from './turn.ts';

// also finds the words of languages that are written without spaces
const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });
const wordsOf = (sentence: string): string[] =>
  [...segmenter.segment(sentence.toLowerCase())]
    .filter(part => part.isWordLike)
    .map(part => part.segment);

/** The same word, or one with another ending: "ironing" and "iron", "runs" and "run". */
function isSameWord(one: string, other: string): boolean {
  const start = Math.min(4, one.length, other.length);
  return one === other || (start >= 3 && one.slice(0, start) === other.slice(0, start));
}
const countLetters = (words: string[]) => words.join('').length;

/** Whether the person said at least half of it, counted in letters so that "a" and "the" hardly matter. A sentence from a shop page was not said. */
export function comesFrom(message: string, sentence: string): boolean {
  const said = wordsOf(message);
  const words = wordsOf(sentence);
  const known = words.filter(word => said.some(other => isSameWord(word, other)));
  return known.length > 0 && countLetters(known) * 2 >= countLetters(words);
}

export const memoryKit: Kit = turn => ({
  remember: make(
    turn,
    'Keep one lasting fact or wish of the person in mind for all later conversations, such as "Hates ironing". Only what they say themselves in their last message and what will still matter in a month. Not for what other tools save: sizes, how a garment is called or fits, home clothes, trips, events.',
    z.object({
      sentence: text(LONGEST_MEMORY).describe(
        'One short sentence, in the language and the words of the person',
      ),
      replaces: nil(text(40)).describe('Id of a remembered sentence that this one corrects'),
    }),
    ({ sentence, replaces }) => {
      if (!comesFrom(turn.message, sentence)) {
        throw new Fail(400, 'not_said', 'The person did not say that in their last message.');
      }
      const { memory, undo } = addMemory(turn.r, sentence, replaces ?? undefined);
      turn.done({ id: id('e'), text: 'Remembered', title: memory.text, undo });
      return { remembered: memory.text, can_be_undone: true };
    },
  ),
  forget: make(
    turn,
    'Forget one remembered sentence, when the person asks for it or says it is no longer true.',
    z.object({ id: text(40) }),
    input => {
      if (turn.deleted) {
        throw new Fail(
          409,
          'one',
          'Something was deleted already. Ask the person to say so again for the next one.',
        );
      }
      const { memory, change } = deleteMemory(turn.r, input.id);
      turn.deleted++;
      turn.done({ id: id('e'), text: 'Forgotten', title: memory.text, undo: change.undo });
      return { forgotten: memory.text, can_be_undone: true };
    },
  ),
});
