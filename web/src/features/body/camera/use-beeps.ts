import { useEffect, useRef } from 'react';
import { lastUsed } from './camera-settings.ts';

interface Note {
  hertz: number;
  /** Seconds after the first note. */
  start: number;
  length: number;
}

const BEEPS = {
  tick: [{ hertz: 880, start: 0, length: 0.09 }],
  go: [{ hertz: 1320, start: 0, length: 0.4 }],
  done: [
    { hertz: 880, start: 0, length: 0.12 },
    { hertz: 1320, start: 0.13, length: 0.22 },
  ],
  bad: [
    { hertz: 330, start: 0, length: 0.16 },
    { hertz: 330, start: 0.24, length: 0.16 },
  ],
} satisfies Record<string, Note[]>;

const LOUDNESS = 0.35;

function playNote(audio: AudioContext, { hertz, start, length }: Note) {
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  const { gain } = volume;
  const from = audio.currentTime + start;
  const until = from + length;
  oscillator.frequency.value = hertz;
  // in and out softly, or it clicks
  gain.setValueAtTime(0, from);
  gain.linearRampToValueAtTime(LOUDNESS, from + 0.01);
  gain.setValueAtTime(LOUDNESS, until - 0.03);
  gain.linearRampToValueAtTime(0, until);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(from);
  oscillator.stop(until);
}

/** Short beeps, for whoever cannot see the screen. A sound needs a tap first, so it is made in the press of Start. */
export function useBeeps() {
  const audio = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      audio.current?.close().catch(() => {});
      audio.current = null;
    },
    [],
  );
  const prepare = () => {
    try {
      audio.current ??= new AudioContext();
      audio.current.resume();
    } catch {
      // silent then
    }
  };
  const play = (name: keyof typeof BEEPS) => {
    const context = audio.current;
    if (!context || lastUsed.isMuted) {
      return;
    }
    for (const note of BEEPS[name]) {
      playNote(context, note);
    }
  };
  return { prepare, play };
}
