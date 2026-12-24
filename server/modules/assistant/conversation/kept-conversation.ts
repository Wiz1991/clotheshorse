// The conversation of a person as it is kept in the store.
import type { Deed } from '../../../../shared/orders.ts';
import type { ChatAsk, ChatDone, ChatMessage } from '../../../../shared/types.ts';
import { Fail, type Store } from '../../../core/store.ts';
import type { Pending } from '../plan-rules.ts';

export interface Conversation {
  messages: ChatMessage[];
  pending?: Pending;
  /** What waits for a tap on a picture, by the id of the question. */
  asks?: Record<string, Deed>;
}

const KEY = 'chat';
/** How much is kept. Older messages go first. */
const MOST_MESSAGES = 80;
const MOST_CHARACTERS = 120_000;

export const loadConversation = (store: Store): Conversation =>
  store.kv<Conversation>(KEY) ?? { messages: [] };
export const clearConversation = (store: Store) => store.setKv(KEY, null);

export function saveConversation(store: Store, { messages: all, pending, asks }: Conversation) {
  const messages = newestMessages(all);
  if (!messages.length) {
    clearConversation(store);
    return;
  }
  const open = openQuestions(messages);
  const openAsks = Object.entries(asks ?? {}).filter(([id]) => open.has(id));
  store.setKv(KEY, {
    messages,
    ...(pending && { pending }),
    ...(openAsks.length && { asks: Object.fromEntries(openAsks) }),
  });
}
/** Starts with something the person said. */
function newestMessages(all: ChatMessage[]): ChatMessage[] {
  let messages = all.slice(-MOST_MESSAGES);
  while (messages.length > 2 && JSON.stringify(messages).length > MOST_CHARACTERS) {
    messages = messages.slice(1);
  }
  const firstQuestion = messages.findIndex(message => message.role === 'user');
  return firstQuestion < 0 ? [] : messages.slice(firstQuestion);
}
function openQuestions(messages: ChatMessage[]): Set<string> {
  const parts = messages.flatMap(message => message.parts);
  return new Set(
    parts.flatMap(part =>
      part.type === 'data-ask' && part.data.state === 'open' ? [part.data.id] : [],
    ),
  );
}

/** What the talk is about when nobody says so: the last trip, event or single garment it had to do with that is still there. */
export function lastTopic(store: Store, messages: ChatMessage[]): string | undefined {
  const parts = messages.slice(-12).flatMap(message => message.parts);
  for (const part of parts.reverse()) {
    if (part.type === 'data-card') {
      const card = part.data;
      if ((card.kind === 'trip' || card.kind === 'plan') && store.get(card.kind, card.id)) {
        return card.id;
      }
    }
    if (part.type === 'data-done' && part.data.ids?.length === 1) {
      const [itemId] = part.data.ids;
      if (store.get('item', itemId)) {
        return itemId;
      }
    }
  }
  return undefined;
}

type CardData = { 'data-ask': ChatAsk; 'data-done': ChatDone };
/** A card with buttons, and the message it belongs to. */
export function findCard<Type extends keyof CardData>(
  { messages }: Conversation,
  type: Type,
  id: string,
): { message: ChatMessage; card: CardData[Type] } {
  for (const message of messages) {
    for (const part of message.parts) {
      if (part.type === type && part.data.id === id) {
        return { message, card: part.data as CardData[Type] };
      }
    }
  }
  throw new Fail(404, 'not_found', 'That is not here any more.');
}
