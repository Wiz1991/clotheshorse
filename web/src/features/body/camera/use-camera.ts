import { type RefObject, useEffect, useRef, useState } from 'react';
import type { CameraProblem } from './camera-problem.ts';
import type { WantedCamera } from './camera-settings.ts';
import { type Camera, openCamera } from './open-camera.ts';

/** The camera, on only while this is on screen and the page is in front. */
export function useCamera(
  video: RefObject<HTMLVideoElement | null>,
  wanted: WantedCamera,
  onFail: (problem: CameraProblem) => void,
) {
  const [camera, setCamera] = useState<Camera | null>(null);
  const failRef = useRef(onFail);
  failRef.current = onFail;
  useEffect(
    () =>
      openCamera(() => video.current, wanted, {
        onChange: setCamera,
        onFail: problem => failRef.current(problem),
      }),
    [wanted.facing, wanted.id],
  );
  return camera;
}
