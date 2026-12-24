import { useChat } from '@ai-sdk/react';
import { useEffect } from 'react';
import { useAssistant } from './assistant-store.ts';
import { getChat, loadConversation, type Message } from './conversation.ts';

/** A phone that wakes up needs a moment until it is online again. */
const WAKE_UP_TIME = 600;

/** Brings an answer that was finished while the phone was asleep. */
function useFreshConversation() {
  useEffect(() => {
    void loadConversation();
    let timer = 0;
    const reload = () => {
      if (!document.hidden) {
        timer = window.setTimeout(loadConversation, WAKE_UP_TIME);
      }
    };
    document.addEventListener('visibilitychange', reload);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', reload);
    };
  }, []);
}

const hasWords = (message: Message) =>
  message.parts.some(part => part.type === 'text' && part.text);

/** A card stands once, under the last answer about it: the index of that message, by the id of the card. */
function findCardPlaces(messages: Message[]) {
  const places = new Map<string, number>();
  for (const [index, message] of messages.entries()) {
    for (const part of message.parts) {
      if (part.type === 'data-card') {
        places.set(part.data.id, index);
      }
    }
  }
  return places;
}

export function useConversation() {
  const { isLoaded } = useAssistant();
  const { messages, status, error } = useChat<Message>({
    chat: getChat(),
    // what was said before comes first
    resume: isLoaded,
    throttle: 50,
  });
  useFreshConversation();
  const isBusy = status === 'submitted' || status === 'streaming';
  const last = messages.at(-1);
  const isAnswering = last?.role === 'assistant' && hasWords(last);
  /** Stopped before a word was said. */
  const isUnanswered =
    !!last && (last.role === 'user' || !last.parts.some(part => part.type !== 'text' || part.text));
  return {
    messages,
    error,
    isBusy,
    isWaiting: isBusy && !isAnswering,
    hasNoAnswer: !isBusy && !error && isLoaded && isUnanswered,
    isEmpty: isLoaded && !messages.length && !isBusy,
    cardPlaces: findCardPlaces(messages),
  };
}
