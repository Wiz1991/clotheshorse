// The sounds around a conversation out loud, for somebody who does not look: one says "speak now", one "I am working on it", one "that did not work", one "I have stopped listening". And what a phone wants before it lets a page speak at all.
import { create } from 'zustand';
import { readStored, writeStored } from '../../lib/stored.ts';

const STORAGE_KEY = 'dresser:silent';

/** Whether this device answers out loud when it is spoken to. */
export const useSilence = create<{ isSilent: boolean }>(() => ({
  isSilent: readStored(STORAGE_KEY) === 'yes',
}));
export function setSilent(isSilent: boolean) {
  writeStored(STORAGE_KEY, isSilent ? 'yes' : null);
  useSilence.setState({ isSilent });
}
export const canSpeak = () => 'speechSynthesis' in window;
export const speaksHere = () => canSpeak() && !useSilence.getState().isSilent;

/** One for the whole conversation: a phone lets a page make a new one only within a tap. */
let sound: AudioContext | null = null;

/** Safari decides by this whether a page is heard with the phone on silent, and whether it may use the microphone. TypeScript does not know it yet. */
type AudioSession = { type: 'auto' | 'playback' | 'play-and-record' };
export function setAudioSession(type: AudioSession['type']) {
  const { audioSession } = navigator as Navigator & { audioSession?: AudioSession };
  if (audioSession) {
    audioSession.type = type;
  }
}

export function openSound() {
  sound ??= new AudioContext();
  // an iPhone switches it off for a call, and while it speaks
  void sound.resume().catch(() => {});
  return sound;
}
export function closeSound() {
  void sound?.close().catch(() => {});
  sound = null;
  setAudioSession('auto');
}

/** Has to be called right from the tap: afterwards the page may make sounds and speak by itself. */
export function allowSpeaking() {
  openSound();
  if (!speechSynthesis.speaking) {
    const nothing = new SpeechSynthesisUtterance(' ');
    nothing.volume = 0;
    speechSynthesis.speak(nothing);
  }
}

/** Notes in hertz, one after the other. Up: your turn. Down: the end. */
const CUES = {
  listen: [660, 880],
  think: [440],
  end: [880, 660],
  fail: [262, 262],
};
const NOTE = 0.09;
const LOUDNESS = { listen: 0.16, think: 0.05, end: 0.12, fail: 0.18 };
/** How long the sound before listening takes, in ms. It is not something that was said. */
export const CUE_TIME = 2 * NOTE * 1000 + 60;

export function playCue(name: keyof typeof CUES) {
  if (sound?.state !== 'running') {
    return;
  }
  const { currentTime, destination } = sound;
  for (const [index, pitch] of CUES[name].entries()) {
    const from = currentTime + index * NOTE;
    const note = sound.createOscillator();
    const volume = sound.createGain();
    note.frequency.value = pitch;
    // without a soft beginning and end it clicks
    volume.gain.setValueAtTime(0, from);
    volume.gain.linearRampToValueAtTime(LOUDNESS[name], from + 0.015);
    volume.gain.exponentialRampToValueAtTime(0.0001, from + NOTE);
    note.connect(volume).connect(destination);
    note.start(from);
    note.stop(from + NOTE);
  }
}
