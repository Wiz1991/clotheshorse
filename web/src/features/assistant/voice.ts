// Speaking instead of typing. With a service on the server the sound is recorded here and turned into words there; nothing of it is kept. Without one the browser listens by itself, where it can.
import type { State } from '../../../../shared/types.ts';
import { getAssistant, sendMessage, updateAssistant } from './assistant-store.ts';
import { findBrowserSpeech, listenInBrowser } from './browser-speech.ts';
import { recordSpeech } from './record-speech.ts';
import { type EndListening, NOTHING_HEARD, type SpeechEvents } from './speech-events.ts';

/** How long what was understood stands in the box before it is sent, so that it can be read. */
const READING_TIME = 700;

let way: 'server' | 'browser' | null = null;
let isUnsupported = false;
let endListening: EndListening | null = null;

function findWay(state: State) {
  if (isUnsupported || !window.isSecureContext) {
    return null;
  }
  const canRecord = !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window;
  if (state.can?.hear && canRecord) {
    return 'server';
  }
  return findBrowserSpeech() ? 'browser' : null;
}

/** Which way works here, or null: then there is no microphone. A page that is not opened over https gets none from the browser. */
export function canHear(state: State) {
  way = findWay(state);
  return way;
}

/** Not part of the state: it changes twenty times a second. */
let showLevel = (_level: number) => {};
export function onLevel(listener: (level: number) => void) {
  showLevel = listener;
  return () => {
    showLevel = () => {};
  };
}

function finishListening() {
  endListening = null;
  showLevel(0);
}

function showProblem(voiceProblem: string) {
  finishListening();
  updateAssistant({ voice: 'off', voiceProblem });
}

/** What was understood stands in the box for a moment, so that it can be read, and is sent. */
function takeWords(words: string) {
  finishListening();
  const heard = words.trim();
  if (!heard) {
    showProblem(NOTHING_HEARD);
    return;
  }
  const text = [getAssistant().text.trim(), heard].filter(Boolean).join(' ');
  updateAssistant({ voice: 'off', text });
  setTimeout(() => {
    if (getAssistant().text.endsWith(heard)) {
      void sendMessage();
    }
  }, READING_TIME);
}

const EVENTS: SpeechEvents = {
  onStart: end => {
    endListening = end;
  },
  onLevel: level => showLevel(level),
  onHeard: takeWords,
  onProblem: showProblem,
  onUnsupported: () => {
    isUnsupported = true;
    way = null;
    showProblem('Speaking does not work in this browser');
  },
};

export async function startListening() {
  if (getAssistant().voice !== 'off' || !way) {
    return;
  }
  updateAssistant({ voice: 'asking', voiceProblem: '' });
  return way === 'server' ? recordSpeech(EVENTS) : listenInBrowser(EVENTS);
}

export const cancelListening = () => endListening?.(true);

export const toggleListening = () =>
  getAssistant().voice === 'off' ? startListening() : endListening?.();
