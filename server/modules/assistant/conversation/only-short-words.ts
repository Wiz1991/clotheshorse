// The last check on what the assistant says, for when somebody talks the model into something else: an answer about clothes is a few sentences, never code and never an essay.

interface Words {
  id: string;
  text: string;
}
/** Far more than the few sentences it is asked for, and too little to be of use for other work. */
export const LONGEST_ANSWER = 1500;
export const OFF_TOPIC = 'I only help with clothes, laundry, outfits and packing.';
const CODE = '```';

/** Passes the words on until there is code in them or there are too many. Then the answer ends, and with it what it costs. */
export async function* onlyShortWords(answer: AsyncIterable<Words>): AsyncGenerator<Words> {
  let length = 0;
  let heldBack = '';
  let lastId = '';
  for await (const { id, text } of answer) {
    if (heldBack && id !== lastId) {
      yield { id: lastId, text: heldBack };
      heldBack = '';
    }
    lastId = id;
    const words = heldBack + text;
    const code = words.indexOf(CODE);
    if (code >= 0) {
      if (words.slice(0, code)) {
        yield { id, text: words.slice(0, code) };
      }
      yield { id: 'off-topic', text: OFF_TOPIC };
      return;
    }
    // the mark of code can come in two pieces
    heldBack = /`{1,2}$/.exec(words)?.[0] ?? '';
    const ready = words.slice(0, words.length - heldBack.length);
    if (length + ready.length > LONGEST_ANSWER) {
      yield { id, text: `${ready.slice(0, LONGEST_ANSWER - length)}…` };
      return;
    }
    length += ready.length;
    if (ready) {
      yield { id, text: ready };
    }
  }
  if (heldBack) {
    yield { id: lastId, text: heldBack };
  }
}
