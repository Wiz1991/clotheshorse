// What a button under an answer does: choosing one of the garments, and taking something back. The buttons and the assistant use the same.
import type { ChatMessage, ChatPart } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { fulfil } from '../deeds.ts';
import { type Conversation, findCard } from './kept-conversation.ts';

const dealtWith = () => new Fail(409, 'done', 'That is dealt with already.');

interface Picked {
  ask: string;
  group: number;
  /** Left out: none of them. */
  item?: string;
}
interface PickResult {
  /** The message with the question, as it is now. */
  message: ChatMessage;
  /** What came of it, once every garment is chosen. Whoever calls puts it into a message. */
  outcome?: Exclude<ChatPart, { type: 'text' }>;
}

/** No model is asked again: what is to be done is known since the question. */
export function answerWhichOne(
  dresser: Dresser,
  conversation: Conversation,
  picked: Picked,
): PickResult {
  const { message, card } = findCard(conversation, 'data-ask', picked.ask);
  const deed = conversation.asks?.[card.id];
  if (card.state !== 'open' || !deed) {
    throw dealtWith();
  }
  if (!picked.item) {
    card.state = 'none';
    return { message };
  }
  const group = card.groups[picked.group];
  if (!group?.ids.includes(picked.item)) {
    throw new Fail(400, 'invalid', 'That was not one of them.');
  }
  dresser.store.need('item', picked.item);
  group.chosen = picked.item;
  const chosen = card.groups.flatMap(one => one.chosen || []);
  if (chosen.length < card.groups.length) {
    return { message };
  }
  card.state = 'done';
  return { message, outcome: fulfil(dresser, deed, [...new Set(chosen)]) };
}

/** Gives the message it was done in, as it is now. */
export function takeBack(
  { store }: Dresser,
  conversation: Conversation,
  doneId: string,
): ChatMessage {
  const { message, card } = findCard(conversation, 'data-done', doneId);
  if (!card.undo || card.undone) {
    throw dealtWith();
  }
  store.undo(card.undo);
  card.undone = true;
  return message;
}
