// Which voice reads an answer, and where it can be cut while it is still being written.
import { describe, expect, it } from 'vitest';
import { chooseVoice, splitSentences } from '../../../web/src/features/assistant/speaker.ts';

const voice = (name: string, lang: string) =>
  ({ name, lang, voiceURI: name, default: true, localService: true }) as SpeechSynthesisVoice;
const IPHONE = [
  voice('Albert', 'en-US'),
  voice('Eddy (English (UK))', 'en-GB'),
  voice('Samantha', 'en-US'),
  voice('Daniel', 'en-GB'),
  voice('Zosia', 'pl-PL'),
];
const chosen = (voices: SpeechSynthesisVoice[], language: string, preferred: string[]) =>
  chooseVoice(voices, language, preferred)?.name;

describe('The voice', () => {
  it('speaks the language of the answer, not that of the phone', () => {
    expect(chosen(IPHONE, 'pl', ['en-GB'])).toBe('Zosia');
    expect(chosen(IPHONE, 'en', ['pl-PL'])).toBe('Samantha');
  });

  it('is never one of the joke voices, and has the accent of the person', () => {
    expect(chosen(IPHONE, 'en-US', ['en-GB'])).toBe('Daniel');
    expect(chosen(IPHONE.slice(0, 2), 'en', ['en-GB'])).toBeUndefined();
  });

  it('is a better one when it is installed', () => {
    const more = [...IPHONE, voice('Zoe (Premium)', 'en-US'), voice('Daniel (Enhanced)', 'en-GB')];
    expect(chosen(more, 'en', ['en-GB'])).toBe('Zoe (Premium)');
  });

  it('is also found where the language is written with a line below', () => {
    expect(chosen([voice('English', 'en_GB')], 'en', [])).toBe('English');
  });
});

describe('Sentences', () => {
  it('waits for the end of one before it is read', () => {
    expect(splitSentences('The black jeans are in the laundry. The grey ju', false)).toEqual([
      'The black jeans are in the laundry. ',
    ]);
    expect(splitSentences('It is 12.', false)).toEqual([]);
  });

  it('leaves nothing out at the end', () => {
    const text = 'Wear the navy jumper. It is cold\nand dry';
    expect(splitSentences(text, true).join('')).toBe(text);
  });
});
