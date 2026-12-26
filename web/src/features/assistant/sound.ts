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

/** The server makes the voice (State.can.speak). It is played like any other sound, so it is heard on an iPhone that is on silent. The voices of the iPhone are not: iOS plays those as if the page had asked for nothing, and they can stop the microphone (https://bugs.webkit.org/show_bug.cgi?id=218815). */
let hasOwnVoice = false;
export const setOwnVoice = (isThere: boolean) => {
  hasOwnVoice = isThere;
};
export const usesOwnVoice = () => hasOwnVoice;
export const canSpeak = () => hasOwnVoice || 'speechSynthesis' in window;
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
  if (!hasOwnVoice && !speechSynthesis.speaking) {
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

/** After the microphone an iPhone needs a moment before the page can be heard again. */
const WAKING_TIME = 2000;
async function wakeSound() {
  const awake = openSound();
  const until = performance.now() + WAKING_TIME;
  while (awake.state !== 'running') {
    if (performance.now() > until) {
      throw new Error('No sound');
    }
    await new Promise(resolve => setTimeout(resolve, 50));
    void awake.resume().catch(() => {});
  }
  return awake;
}

let playing: AudioBufferSourceNode | null = null;
/** Until the end, or until `stopSound()`. */
export async function playSound(file: ArrayBuffer, isWanted: () => boolean, onStart: () => void) {
  const awake = await wakeSound();
  const buffer = await awake.decodeAudioData(file);
  if (!isWanted()) {
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const source = awake.createBufferSource();
    source.buffer = buffer;
    source.connect(awake.destination);
    // a phone call stops it without a word
    const tooLate = setTimeout(() => reject(new Error('No sound')), buffer.duration * 1000 + 3000);
    source.onended = () => {
      clearTimeout(tooLate);
      resolve();
    };
    playing = source;
    source.start();
    onStart();
  });
}
export function stopSound() {
  playing?.stop();
  playing = null;
}
