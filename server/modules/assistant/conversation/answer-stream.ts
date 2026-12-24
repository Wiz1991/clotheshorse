import { Readable } from 'node:stream';

export const STREAM_HEADERS = {
  'content-type': 'text/event-stream; charset=utf-8',
  'x-vercel-ai-ui-message-stream': 'v1',
  'x-accel-buffering': 'no',
};
interface Listener {
  next: (event: string) => void;
  end: () => void;
}

/** An answer in the making. Everything said so far is kept for a page that comes back to it. */
export class AnswerStream {
  isOpen = true;
  readonly stop = new AbortController();
  #said: string[] = [];
  #listeners = new Set<Listener>();

  get isStopped() {
    return this.stop.signal.aborted;
  }
  say(chunk: Record<string, unknown>) {
    this.#send(JSON.stringify(chunk));
  }
  end() {
    if (!this.isOpen) {
      return;
    }
    this.isOpen = false;
    this.#send('[DONE]');
    for (const listener of this.#listeners) {
      listener.end();
    }
    this.#listeners.clear();
  }
  /** From the beginning, whenever somebody starts to listen. */
  listen(): Readable {
    const output = new Readable({ read() {} });
    for (const event of this.#said) {
      output.push(event);
    }
    if (!this.isOpen) {
      output.push(null);
      return output;
    }
    const listener: Listener = {
      next: event => void output.push(event),
      end: () => void output.push(null),
    };
    this.#listeners.add(listener);
    output.on('close', () => this.#listeners.delete(listener));
    return output;
  }
  #send(data: string) {
    const event = `data: ${data}\n\n`;
    this.#said.push(event);
    for (const listener of this.#listeners) {
      listener.next(event);
    }
  }
}
