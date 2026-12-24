import { type RefObject, useEffect, useState } from 'react';
import { findLightHint, findPlaceHint, type Hint, type Kind } from '../../../lib/pose/index.ts';
import type { Phase } from './camera-phase.ts';
import type { Camera } from './open-camera.ts';
import { freeCanvas, makeCanvas, readFrame } from './take-picture.ts';

export type PoseHint = Hint | 'fits' | null;

const LOOK_EVERY = 250;

/** The live picture is looked at four times a second; a hint has to be there twice in a row. */
export function usePoseHint(
  video: RefObject<HTMLVideoElement | null>,
  camera: Camera | null,
  phase: Phase,
  kind: Kind,
) {
  const [hint, setHint] = useState<PoseHint>(null);
  useEffect(() => {
    setHint(null);
    if (!camera || (phase !== 'ready' && phase !== 'count')) {
      return;
    }
    const canvas = makeCanvas(214, 320);
    let previous: unknown = null;
    const timer = setInterval(() => {
      const picture = video.current && readFrame(video.current, canvas);
      if (!picture) {
        return;
      }
      const isCounting = phase === 'count';
      const found = findLightHint(picture) ?? (isCounting ? findPlaceHint(picture, kind) : null);
      if (found === previous) {
        setHint(found);
      }
      previous = found;
    }, LOOK_EVERY);
    return () => {
      clearInterval(timer);
      freeCanvas(canvas);
    };
  }, [camera, phase, kind]);
  return hint;
}
