// Reads an answer out with a voice of the device, sentence by sentence while it is still being written. Costs nothing, and the words stay on the device when its voice does.
import EasySpeech from 'easy-speech';
import { removeMarkdown } from './plain-text.ts';

/** Voices that are jokes or sound like a machine from the eighties. Apple lists them among the others. */
const TOYS =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i;
const BEST = /premium|natural|neural|siri/i;
const GOOD = /enhanced|google|online/i;

const tagOf = (voice: SpeechSynthesisVoice) => voice.lang.replace('_', '-').toLowerCase();
const languageOf = (tag: string) => tag.split('-')[0].toLowerCase();

/** The best voice for a language. `preferred`: the languages of the device, which say whether English is British. */
export function chooseVoice(
  voices: SpeechSynthesisVoice[],
  language: string,
  preferred: readonly string[],
): SpeechSynthesisVoice | undefined {
  const regions = preferred.map(tag => tag.toLowerCase()).filter(tag => tag.includes('-'));
  const rate = (voice: SpeechSynthesisVoice) => {
    const label = `${voice.name} ${voice.voiceURI}`;
    const quality = (BEST.test(label) && 2) || (GOOD.test(label) && 1) || 0;
    const region = regions.includes(tagOf(voice)) ? 1 : 0;
    // how well it can be understood counts more than the accent
    return quality * 4 + region * 2 + (voice.default ? 1 : 0);
  };
  return voices
    .filter(voice => languageOf(tagOf(voice)) === languageOf(language) && !TOYS.test(voice.name))
    .sort((one, other) => rate(other) - rate(one))[0];
}

/** Desktop Chrome falls silent in anything that takes longer than about 14 seconds. */
const LONGEST = 180;
/** The whole sentences in this text, and with `isWhole` also what comes after the last one. */
export function splitSentences(text: string, isWhole: boolean): string[] {
  const parts = [...new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text)].map(
    ({ segment }) => segment,
  );
  // more may still come: "12." can become "12.5"
  return isWhole ? parts : parts.slice(0, -1);
}
const splitLong = (sentence: string) =>
  sentence.length > LONGEST ? sentence.split(/(?<=[,;:–]) /) : [sentence];

const LOADING_TIME = 2000;
/** Much slower than anybody speaks. Some browsers never say that a sentence is over. */
const giveUpAfter = (text: string) => 4000 + text.length * 150;

let language = 'en';
export const setLanguage = (tag: string) => {
  language = tag;
};

/** Counts up when it is told to be quiet: what waited for its turn before is not said any more. */
let round = 0;
let taken = 0;
let queue = Promise.resolve();
let onSound = () => {};

let voicesLoaded: Promise<unknown> | undefined;
/** Browsers list them only a moment after the page asks. */
const loadVoices = () =>
  (voicesLoaded ??= EasySpeech.init({ quiet: true, maxTimeout: LOADING_TIME, interval: 100 }));

async function speak(sentence: string, mine: number) {
  const text = removeMarkdown(sentence).trim();
  if (!/[\p{L}\p{N}]/u.test(text)) {
    return;
  }
  await loadVoices();
  if (mine !== round) {
    return;
  }
  const voices = speechSynthesis.getVoices();
  let timer = 0;
  await Promise.race([
    EasySpeech.speak({
      text,
      voice: chooseVoice(voices, language, navigator.languages),
      // a device that does not list its voices still has one
      force: true,
      start: () => {
        if (mine === round) {
          onSound();
        } else {
          speechSynthesis.cancel();
        }
      },
    }).catch(() => {}),
    new Promise(resolve => {
      timer = window.setTimeout(resolve, giveUpAfter(text));
    }),
  ]);
  clearTimeout(timer);
}

/** A new answer. `whenHeard` is called with the first sound of each sentence. */
export function startReading(whenHeard: () => void) {
  stopReading();
  taken = 0;
  onSound = whenHeard;
}

/** The answer as far as it is there. What was read before is not read again. */
export function readAlong(answer: string, isWhole = false) {
  const mine = round;
  for (const sentence of splitSentences(answer.slice(taken), isWhole)) {
    taken += sentence.length;
    for (const part of splitLong(sentence)) {
      queue = queue.then(() => (mine === round ? speak(part, mine) : undefined));
    }
  }
}

/** Reads the rest. False when it was told to be quiet before the end. */
export async function finishReading(answer: string) {
  const mine = round;
  readAlong(answer, true);
  await queue;
  return mine === round;
}

export function stopReading() {
  round += 1;
  queue = Promise.resolve();
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
  }
}
