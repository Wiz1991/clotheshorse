// Reads an answer out, sentence by sentence while it is still being written: with the voice that the server makes, or else with one of the device. Neither costs anything.
import EasySpeech from 'easy-speech';
import { whose } from '../../lib/api.ts';
import { removeMarkdown } from './plain-text.ts';
import { playSound, stopSound, usesOwnVoice } from './sound.ts';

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
/** A voice that comes over the network takes a second or two. */
const BEGINNING_TIME = 5000;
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
/** Nothing could be heard of this answer. */
let hasFailed = false;
/** Gives up the sentences that the server still works on. */
let waiting = new AbortController();

/** The voice of the server. */
async function fetchVoice(text: string, signal: AbortSignal) {
  const response = await fetch('/api/say', {
    method: 'POST',
    credentials: 'same-origin',
    signal,
    headers: {
      'content-type': 'application/json',
      'x-dresser': '1',
      ...(whose() && { 'x-dresser-who': whose() }),
    },
    body: JSON.stringify({ text, language }),
  });
  if (!response.ok) {
    throw new Error('No voice');
  }
  return response.arrayBuffer();
}

let voicesLoaded: Promise<unknown> | undefined;
/** Browsers list them only a moment after the page asks. */
const loadVoices = () =>
  (voicesLoaded ??= EasySpeech.init({ quiet: true, maxTimeout: LOADING_TIME, interval: 100 }));

/** A voice of the device. Throws when it does not begin: that is how a browser says no. */
async function speakOnDevice(text: string, isWanted: () => boolean) {
  await loadVoices();
  if (!isWanted()) {
    return;
  }
  let hasBegun = false;
  let timer = 0;
  const giveUp = new Promise<void>(resolve => {
    timer = window.setTimeout(() => {
      if (hasBegun) {
        timer = window.setTimeout(resolve, giveUpAfter(text));
      } else {
        resolve();
      }
    }, BEGINNING_TIME);
  });
  await Promise.race([
    EasySpeech.speak({
      text,
      voice: chooseVoice(speechSynthesis.getVoices(), language, navigator.languages),
      // a device that does not list its voices still has one
      force: true,
      // older iPhones drop what is said right after something was cancelled. Its types do not know it
      ...({ noStop: true } as object),
      start: () => {
        hasBegun = true;
        if (isWanted()) {
          onSound();
        } else {
          speechSynthesis.cancel();
        }
      },
    }),
    giveUp,
  ]).finally(() => clearTimeout(timer));
  if (!hasBegun && isWanted()) {
    speechSynthesis.cancel();
    throw new Error('No sound');
  }
}

/** Its sound is asked for at once, so that it is there when the sentence before is over. */
function addSentence(sentence: string) {
  const text = removeMarkdown(sentence).trim();
  if (!/[\p{L}\p{N}]/u.test(text)) {
    return;
  }
  const mine = round;
  const isWanted = () => mine === round && !hasFailed;
  const made = usesOwnVoice() ? fetchVoice(text, waiting.signal) : null;
  // looked at when it is its turn
  made?.catch(() => {});
  const speak = async () => {
    const isHeard =
      !!made &&
      (await made
        .then(sound => playSound(sound, isWanted, onSound))
        .then(
          () => true,
          () => false,
        ));
    if (!isHeard && isWanted()) {
      await speakOnDevice(text, isWanted);
    }
  };
  queue = queue.then(async () => {
    if (isWanted()) {
      await speak().catch(() => {
        hasFailed ||= mine === round;
      });
    }
  });
}

/** A new answer. `whenHeard` is called with the first sound of each sentence. */
export function startReading(whenHeard: () => void) {
  stopReading();
  taken = 0;
  hasFailed = false;
  onSound = whenHeard;
}

/** The answer as far as it is there. What was read before is not read again. */
export function readAlong(answer: string, isWhole = false) {
  for (const sentence of splitSentences(answer.slice(taken), isWhole)) {
    taken += sentence.length;
    splitLong(sentence).forEach(addSentence);
  }
}

/** Reads the rest. 'stopped' when it was told to be quiet before the end, 'failed' when the device makes no sound. */
export async function finishReading(answer: string): Promise<'read' | 'stopped' | 'failed'> {
  const mine = round;
  readAlong(answer, true);
  await queue;
  if (mine !== round) {
    return 'stopped';
  }
  return hasFailed ? 'failed' : 'read';
}

export function stopReading() {
  round += 1;
  queue = Promise.resolve();
  waiting.abort();
  waiting = new AbortController();
  stopSound();
  if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) {
    speechSynthesis.cancel();
  }
}
