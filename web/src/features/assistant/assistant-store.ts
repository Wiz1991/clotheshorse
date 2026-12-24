// What every screen may know about the assistant: whether it is open, what is being typed, and what it is about. Kept small, because it is loaded with the first page; the conversation itself is in conversation.ts.
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

/** What the next message is about, what is typed for the person, and whether it is sent or listened to at once. */
export interface Context {
  /** The id of a trip, an event or a garment. */
  about?: string;
  text?: string;
  send?: boolean;
  talk?: boolean;
}

interface AssistantState {
  isOpen: boolean;
  text: string;
  about?: string;
  /** The conversation has come from the server. */
  isLoaded: boolean;
  /** What is being done right now. */
  step: string;
  /** Asking for the microphone, listening, or finding out what was said. */
  voice: 'off' | 'asking' | 'on' | 'reading';
  /** Why nothing was heard. */
  voiceProblem: string;
}

let state: AssistantState = {
  isOpen: false,
  text: '',
  isLoaded: false,
  step: '',
  voice: 'off',
  voiceProblem: '',
};
const listeners = new Set<() => void>();

export const getAssistant = () => state;

export function updateAssistant(change: Partial<AssistantState>) {
  const names = Object.keys(change) as (keyof AssistantState)[];
  if (names.every(name => state[name] === change[name])) {
    return;
  }
  state = { ...state, ...change };
  listeners.forEach(listener => listener());
}

const listen = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useAssistant = () => useSyncExternalStore(listen, getAssistant);

/** From here on the sidebar stands beside the page. */
export const BESIDE_PAGE = '(min-width: 1024px)';
export const isBesidePage = () => matchMedia(BESIDE_PAGE).matches;

/** The field to write in, while the sidebar is open. */
let field: HTMLTextAreaElement | null = null;
export const setMessageField = (element: HTMLTextAreaElement | null) => {
  field = element;
};

/** Has to be called right from the tap: phones open the keyboard and the microphone for nothing else. */
export function openAssistant(context: Context = {}) {
  flushSync(() =>
    updateAssistant({
      voiceProblem: '',
      ...('about' in context && { about: context.about }),
      ...(context.text !== undefined && { text: context.text }),
      isOpen: true,
    }),
  );
  if (!isBesidePage() && !history.state?.assistant) {
    // the way back closes it
    history.pushState({ ...history.state, assistant: true }, '');
  }
  if (context.talk) {
    void import('./voice.ts').then(voice => voice.startListening());
  } else {
    field?.focus({ preventScroll: true });
  }
  if (context.send && context.text) {
    void sendMessage();
  }
}

export function closeAssistant() {
  if (history.state?.assistant) {
    history.back();
  } else {
    updateAssistant({ isOpen: false });
  }
}

/** Going back, or following a link out of it. */
export function followHistory() {
  const follow = () => {
    if (!isBesidePage()) {
      updateAssistant({ isOpen: !!history.state?.assistant });
    }
  };
  follow();
  addEventListener('popstate', follow);
  return () => removeEventListener('popstate', follow);
}

/** Sends what stands in the box. */
export async function sendMessage() {
  const text = state.text.trim();
  if (!text) {
    return;
  }
  const { say } = await import('./conversation.ts');
  if (await say(text)) {
    updateAssistant({ text: '' });
  }
}
