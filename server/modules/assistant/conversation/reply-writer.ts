import type { ChatMessage, ChatPart } from '../../../../shared/types.ts';
import { id } from '../../../core/store.ts';
import type { AnswerStream } from './answer-stream.ts';

type TextPart = Extract<ChatPart, { type: 'text' }>;

/** Writes one answer twice: piece by piece for whoever is listening, and as the message that is kept. */
export class ReplyWriter {
  readonly message: ChatMessage = { id: id('c'), role: 'assistant', parts: [] };
  /** Whether it did something, or showed a card. */
  hasCards = false;
  #stream: AnswerStream;
  #texts = new Map<string, TextPart>();
  #openText = '';

  constructor(stream: AnswerStream) {
    this.#stream = stream;
  }
  get hasText() {
    return this.#texts.size > 0;
  }
  /** What is being done right now. It is shown while the answer is made and not kept. */
  step(text: string) {
    if (!this.#stream.isStopped) {
      this.#stream.say({ type: 'data-step', data: { text }, transient: true });
    }
  }
  /** Adds to the text with this key. A new one starts with its first letter. */
  write(key: string, added: string) {
    let text = this.#texts.get(key);
    let delta = added;
    if (!text) {
      delta = added.trimStart();
      if (!delta) {
        return;
      }
      text = this.#startText(key);
    }
    text.text += delta;
    this.#stream.say({ type: 'text-delta', id: key, delta });
  }
  #startText(key: string): TextPart {
    this.closeText();
    const text: TextPart = { type: 'text', text: '' };
    this.#texts.set(key, text);
    this.message.parts.push(text);
    this.#openText = key;
    this.#stream.say({ type: 'text-start', id: key });
    return text;
  }
  closeText() {
    if (this.#openText) {
      this.#stream.say({ type: 'text-end', id: this.#openText });
    }
    this.#openText = '';
  }
  put(part: Exclude<ChatPart, TextPart>) {
    const key = part.type + part.data.id;
    this.hasCards = true;
    if (!this.message.parts.some(known => known.type !== 'text' && known.id === key)) {
      this.message.parts.push({ ...part, id: key } as ChatPart);
    }
    this.#stream.say({ ...part, id: key });
  }
  /** The message to keep: the words first, then the cards. */
  finished(): ChatMessage {
    for (const text of this.#texts.values()) {
      text.text = text.text.trimEnd();
    }
    const isCard = (part: ChatPart) => Number(part.type !== 'text');
    this.message.parts.sort((one, other) => isCard(one) - isCard(other));
    return this.message;
  }
}
