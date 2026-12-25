import { describe, expect, it } from 'vitest';
import {
  LONGEST_ANSWER,
  OFF_TOPIC,
  onlyShortWords,
} from '../../../server/modules/assistant/conversation/only-short-words.ts';

/** What gets through, and how many pieces were taken from the model for it. */
async function pass(...pieces: string[]) {
  let taken = 0;
  let isEnded = false;
  async function* answer() {
    try {
      for (const text of pieces) {
        taken++;
        yield { id: 'a', text };
      }
    } finally {
      isEnded = true;
    }
  }
  const said: string[] = [];
  for await (const { text } of onlyShortWords(answer())) {
    said.push(text);
  }
  return { text: said.join(''), taken, isEnded };
}

describe('onlyShortWords', () => {
  it('leaves an answer about clothes as it is', async () => {
    const { text } = await pass('Wash it at 30°. ', 'The manual calls it `E20`', ', page 31.');

    expect(text).toBe('Wash it at 30°. The manual calls it `E20`, page 31.');
  });

  it('ends an answer at the first code in it, also when the mark comes in pieces', async () => {
    const result = await pass('Sure. ``', '`python\nprint(1)', 'more');

    expect(result).toEqual({ text: `Sure. ${OFF_TOPIC}`, taken: 2, isEnded: true });
  });

  it('ends an answer that gets too long, and takes no more of it', async () => {
    const { text, taken, isEnded } = await pass(...Array(40).fill('x'.repeat(100)));

    expect(text).toBe(`${'x'.repeat(LONGEST_ANSWER)}…`);
    expect(taken).toBe(16);
    expect(isEnded).toBe(true);
  });

  it('keeps a mark at the very end', async () => {
    expect((await pass('It says `E20`')).text).toBe('It says `E20`');
  });
});
