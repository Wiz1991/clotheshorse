// Remembering and forgetting in the conversation. Only what the person says themselves is kept, never something a tool, a shop page or a calendar said.
import { z } from 'zod';
import { Fail, id } from '../../core/store.ts';
import { addMemory, deleteMemory, LONGEST_MEMORY } from './memory.ts';
import { type Kit, make, nil, text } from './turn.ts';

const wordsOf = (sentence: string): string[] =>
  sentence.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [];
/** Half of its words at least were said, or their beginning: "ironing" and "iron". A sentence from a shop page is not. */
export function comesFrom(message: string, sentence: string): boolean {
  const said = wordsOf(message).map(word => word.slice(0, 4));
  const words = wordsOf(sentence);
  const known = words.filter(word => said.includes(word.slice(0, 4)));
  return known.length > 0 && known.length * 2 >= words.length;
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
      const { memory, change } = deleteMemory(turn.r, input.id);
      turn.done({ id: id('e'), text: 'Forgotten', title: memory.text, undo: change.undo });
      return { forgotten: memory.text, can_be_undone: true };
    },
  ),
});
