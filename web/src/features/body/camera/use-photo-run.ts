import { type RefObject, useEffect, useRef, useState } from 'react';
import type { Fault } from '../../../../../shared/pose.ts';
import type { Kind } from '../../../lib/pose/index.ts';
import { type BodyShot, findFaults } from './body-shot.ts';
import type { Phase } from './camera-phase.ts';
import { pause } from './pause.ts';
import { takeSharpest } from './take-picture.ts';
import type { useBeeps } from './use-beeps.ts';

/** What to do with a picture that has a fault. */
export type FaultAnswer = 'use' | 'again';

const DONE_TIME = 1100;
const ANSWER_TIME = 3500;

export interface PhotoRunOptions {
  video: RefObject<HTMLVideoElement | null>;
  kinds: Kind[];
  /** To count down. */
  seconds: number;
  beeps: ReturnType<typeof useBeeps>;
  onShot: (kind: Kind, shot: BodyShot) => void;
  onEnd: () => void;
  onBroken: () => void;
}

/** Goes through the poses by itself: count down, take the picture, check it, and once more when it has a fault. */
export function usePhotoRun(options: PhotoRunOptions) {
  const { video, kinds, seconds, beeps, onShot, onEnd, onBroken } = options;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [still, setStill] = useState<BodyShot | null>(null);
  const [retryFault, setRetryFault] = useState<Fault | null>(null);
  const run = useRef<AbortController | null>(null);
  const answer = useRef<((answer: FaultAnswer) => void) | null>(null);
  useEffect(() => () => run.current?.abort(), []);

  const stop = () => {
    run.current?.abort();
    run.current = null;
    setPhase('ready');
    setStill(null);
    setRetryFault(null);
  };

  const countDown = async (signal: AbortSignal) => {
    setStill(null);
    setPhase('count');
    for (let left = seconds; left > 0; left--) {
      setSecondsLeft(left);
      beeps.play('tick');
      await pause(1000, signal);
    }
  };

  const shoot = async (kind: Kind, signal: AbortSignal): Promise<Fault[]> => {
    setPhase('shoot');
    beeps.play('go');
    const file = await takeSharpest(video.current!, signal);
    signal.throwIfAborted();
    const url = URL.createObjectURL(file);
    setStill({ file, url, faults: [] });
    setPhase('check');
    const faults = await findFaults(kind, file);
    if (signal.aborted) {
      URL.revokeObjectURL(url);
      throw signal.reason;
    }
    const shot = { file, url, faults };
    onShot(kind, shot);
    setStill(shot);
    return faults;
  };

  /** Nothing when nobody answered in time. */
  const askAboutFault = async (fault: Fault, signal: AbortSignal) => {
    setRetryFault(fault);
    beeps.play('bad');
    setPhase('fix');
    const said = await Promise.race([
      new Promise<FaultAnswer>(resolve => {
        answer.current = resolve;
      }),
      pause(ANSWER_TIME, signal),
    ]);
    answer.current = null;
    return said;
  };

  const takePose = async (kind: Kind, signal: AbortSignal) => {
    for (let attempt = 0; ; attempt++) {
      await countDown(signal);
      const faults = await shoot(kind, signal);
      // once more by itself, then it goes on: whoever stands there alone must not get stuck. What is wrong is said again at the end. A camera that is too weak does not get better
      if (!faults.length || attempt || faults[0] === 'small') {
        setRetryFault(null);
        beeps.play(faults.length ? 'bad' : 'done');
        setPhase('done');
        await pause(DONE_TIME, signal);
        return;
      }
      if ((await askAboutFault(faults[0], signal)) === 'use') {
        setRetryFault(null);
        return;
      }
    }
  };

  const start = async () => {
    beeps.prepare();
    run.current?.abort();
    run.current = new AbortController();
    const { signal } = run.current;
    try {
      for (let next = index; next < kinds.length; next++) {
        setIndex(next);
        await takePose(kinds[next], signal);
      }
      onEnd();
    } catch {
      if (!signal.aborted) {
        stop();
        onBroken();
      }
    }
  };

  const answerFault = (said: FaultAnswer) => answer.current?.(said);
  return { index, phase, secondsLeft, still, retryFault, start, stop, answerFault };
}

export type PhotoRun = ReturnType<typeof usePhotoRun>;
