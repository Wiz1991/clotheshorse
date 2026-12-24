// The browser listens by itself, and shows the words while they are spoken.
import { getAssistant, updateAssistant } from './assistant-store.ts';
import {
  MICROPHONE_BLOCKED,
  NO_MICROPHONE,
  NOTHING_HEARD,
  type SpeechEvents,
} from './speech-events.ts';

/** The part of the Web Speech API that is used here. TypeScript does not know it. */
interface SpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechWindow = Window &
  Partial<Record<'SpeechRecognition' | 'webkitSpeechRecognition', new () => SpeechRecognition>>;

export function findBrowserSpeech() {
  const { SpeechRecognition, webkitSpeechRecognition } = window as SpeechWindow;
  return SpeechRecognition ?? webkitSpeechRecognition;
}

const FAILED = 'Speaking does not work right now';
const PROBLEMS: Record<string, string> = {
  aborted: '',
  'not-allowed': MICROPHONE_BLOCKED,
  'no-speech': NOTHING_HEARD,
  'audio-capture': NO_MICROPHONE,
};
const NEVER_WORKS = ['service-not-allowed', 'language-not-supported'];
/** The browser does not say how loud it is. */
const LEVEL_WHILE_SPEAKING = 0.6;

export function listenInBrowser(events: SpeechEvents) {
  const recognition = new (findBrowserSpeech()!)();
  recognition.lang = navigator.language || 'en-GB';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  const textBefore = getAssistant().text;
  let words = '';
  let isOver = false;

  recognition.onresult = ({ results }) => {
    words = Array.from(results, alternatives => alternatives[0].transcript).join(' ');
    events.onLevel(LEVEL_WHILE_SPEAKING);
    updateAssistant({ text: [textBefore.trim(), words.trim()].filter(Boolean).join(' ') });
  };
  recognition.onerror = ({ error }) => {
    isOver = true;
    updateAssistant({ text: textBefore });
    if (NEVER_WORKS.includes(error)) {
      events.onUnsupported();
    } else {
      events.onProblem(PROBLEMS[error] ?? FAILED);
    }
  };
  recognition.onend = () => {
    if (!isOver) {
      updateAssistant({ text: textBefore });
      events.onHeard(words);
    }
  };
  events.onStart(isCancelled => {
    if (isCancelled) {
      isOver = true;
      updateAssistant({ text: textBefore, voice: 'off' });
      recognition.abort();
    } else {
      recognition.stop();
    }
  });
  try {
    recognition.start();
    updateAssistant({ voice: 'on' });
  } catch {
    events.onProblem(FAILED);
  }
}
