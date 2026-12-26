// The one conversation of this page. It lives outside the screens, so an answer goes on while somebody looks at something else, and it is still there on the way back.
import { Chat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import type { ChatAsk, ChatCard, ChatDone, ChatMessage } from '../../../../shared/types.ts';
import { ApiFail, api, whose } from '../../lib/api.ts';
import { getAssistant, updateAssistant } from './assistant-store.ts';

export type Message = UIMessage<
  { about?: string },
  {
    card: ChatCard;
    done: ChatDone;
    ask: ChatAsk;
    step: { text: string };
    /** A message from before, as it is now. */
    changed: ChatMessage;
    end: object;
  }
>;

const OFFLINE = { error: 'No connection. Check the network and try again.', code: 'offline' };
const SERVER_FAILED = { error: 'That did not work. Try again in a moment.', code: 'server' };

async function reachServer(...request: Parameters<typeof fetch>) {
  try {
    return await fetch(...request);
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      throw error;
    }
    throw new ApiFail(OFFLINE, 0);
  }
}

/** Errors arrive with a sentence that can be shown as it is, like everywhere else. */
const fetchAnswer: typeof fetch = async (...request) => {
  const response = await reachServer(...request);
  if (response.ok) {
    return response;
  }
  const problem = await response.json().catch(() => null);
  const failure = new ApiFail(problem ?? SERVER_FAILED, response.status);
  if (failure.code === 'signed_out' || failure.code === 'other_person') {
    window.dispatchEvent(new Event('dresser:signed-out'));
  }
  throw failure;
};

const getHeaders = () => ({ 'x-dresser': '1', ...(whose() && { 'x-dresser-who': whose() }) });
const refreshPage = () => {
  window.dispatchEvent(new Event('dresser:fresh'));
};
const joinText = (message?: Message) =>
  message?.parts.flatMap(part => (part.type === 'text' ? [part.text] : [])).join('\n') ?? '';
/** The page behind the sidebar: "laundry", "item". The server only takes a plain word. */
const getPage = () => location.hash.slice(1).split('-')[0] || 'today';

/** The server keeps the conversation; only the last message is sent. */
const transport = () =>
  new DefaultChatTransport<Message>({
    api: '/api/chat',
    fetch: fetchAnswer,
    credentials: 'same-origin',
    prepareSendMessagesRequest: ({ messages, trigger }) => {
      const message = messages.findLast(({ role }) => role === 'user');
      return {
        headers: getHeaders(),
        body: {
          text: joinText(message),
          id: message?.id,
          about: message?.metadata?.about,
          page: getPage(),
          ...(getAssistant().isTalking && { spoken: true }),
          ...(trigger === 'regenerate-message' && { again: true }),
        },
      };
    },
    prepareReconnectToStreamRequest: () => ({ api: '/api/chat/stream', headers: getHeaders() }),
  });

let chat: Chat<Message> | null = null;
export function getChat() {
  chat ??= new Chat<Message>({
    id: 'dresser',
    transport: transport(),
    onData: part => {
      if (part.type === 'data-step') {
        updateAssistant({ step: part.data.text });
      } else if (part.type === 'data-end') {
        updateAssistant({ isLastAnswer: true });
      } else {
        if (part.type === 'data-changed') {
          replaceMessage(part.data);
        }
        refreshPage();
      }
    },
    onFinish: () => updateAssistant({ step: '' }),
    onError: () => updateAssistant({ step: '' }),
  });
  return chat;
}

const isIdle = ({ status }: Chat<Message>) => status === 'ready' || status === 'error';

function hasNews(current: Chat<Message>, received: Message[]) {
  const { messages, status } = current;
  if (received.length > messages.length) {
    return true;
  }
  if (received.length < messages.length) {
    // after an error the page has the message that did not arrive
    return status !== 'error';
  }
  return JSON.stringify(received.at(-1)) !== JSON.stringify(messages.at(-1));
}

/** What the server has, unless an answer is just coming in. Called when the conversation opens and whenever the page is looked at again. */
export async function loadConversation() {
  const current = getChat();
  if (getAssistant().isLoaded && !isIdle(current)) {
    return;
  }
  try {
    const { data } = await api<{ data: { messages: ChatMessage[] } }>('GET', '/api/chat');
    const received = data.messages as Message[];
    if (isIdle(current) && hasNews(current, received)) {
      current.messages = received;
    }
  } catch {
    // offline: what is on the page stays
  } finally {
    updateAssistant({ isLoaded: true });
  }
}

/** False while an answer is still being made. `item`: the garment it is about, when a button said so. */
export async function say(text: string, item?: string) {
  const current = getChat();
  if (!isIdle(current)) {
    return false;
  }
  if (!getAssistant().isLoaded) {
    await loadConversation();
  }
  const about = item ?? getAssistant().about;
  updateAssistant({ step: 'Working', about: undefined });
  void current.sendMessage({ text, metadata: about ? { about } : {} });
  return true;
}

export function tryAgain() {
  getChat().clearError();
  updateAssistant({ step: 'Working' });
  return getChat().regenerate();
}

export function stopAnswer() {
  void api('POST', '/api/chat/stop').catch(() => {});
  return getChat().stop();
}

export async function clearConversation() {
  await getChat().stop();
  await api('DELETE', '/api/chat');
  getChat().messages = [];
  getChat().clearError();
  updateAssistant({ step: '', about: undefined });
}

function replaceMessage(changed: ChatMessage) {
  const current = getChat();
  current.messages = current.messages.map(message =>
    message.id === changed.id ? (changed as Message) : message,
  );
}

/** A tap on "Which one?" or on Undo. The server does it and gives the message back as it is now. */
async function updateMessage(url: string, body: unknown) {
  const { data } = await api<{ data: ChatMessage }>('POST', url, body);
  replaceMessage(data);
  refreshPage();
}

/** Without `item`: none of them. */
export const pickGarment = (ask: string, group: number, item?: string) =>
  updateMessage('/api/chat/pick', { ask, group, item });
export const undoAction = (done: string) => updateMessage('/api/chat/undo', { done });
