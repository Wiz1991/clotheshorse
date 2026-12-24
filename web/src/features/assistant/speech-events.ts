// What the two ways to listen, record-speech.ts and browser-speech.ts, tell voice.ts.

export const NOTHING_HEARD = 'Nothing heard';
export const MICROPHONE_BLOCKED = 'Microphone is blocked. Allow it in the settings of the browser.';
export const NO_MICROPHONE = 'No microphone found';

/** Ends the listening. With `isCancelled` nothing of it is used. */
export type EndListening = (isCancelled?: boolean) => void;

/** What the two ways to listen tell this file. */
export interface SpeechEvents {
  onStart: (end: EndListening) => void;
  /** Loudness for the button, 0 to 1. */
  onLevel: (level: number) => void;
  onHeard: (text: string) => void;
  /** Without words nothing is shown. */
  onProblem: (problem: string) => void;
  /** It never works in this browser. */
  onUnsupported: () => void;
}
