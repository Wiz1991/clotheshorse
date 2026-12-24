import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../components/ui/Icon.tsx';
import type { Kind } from '../../../lib/pose/index.ts';
import type { BodyShot } from './body-shot.ts';
import { CameraControls } from './CameraControls.tsx';
import { CameraTool } from './CameraTool.tsx';
import { writeInstruction } from './camera-phase.ts';
import type { CameraProblem } from './camera-problem.ts';
import { lastUsed, type WantedCamera } from './camera-settings.ts';
import type { Camera } from './open-camera.ts';
import { useBeeps } from './use-beeps.ts';
import { useCamera } from './use-camera.ts';
import { useScreenAwake, useTilt } from './use-device.ts';
import { usePhotoRun } from './use-photo-run.ts';
import { usePoseHint } from './use-pose-hint.ts';
import { Viewfinder } from './Viewfinder.tsx';

export interface LiveCameraProps {
  kinds: Kind[];
  onShot: (kind: Kind, shot: BodyShot) => void;
  onEnd: () => void;
  close: () => void;
  onChooseFiles: () => void;
  onFail: (problem: CameraProblem) => void;
}

/** A phone or tablet has a front and a back; a laptop has a list. */
function chooseNextCamera({ isFront, id = '', ids }: Camera): WantedCamera {
  if (navigator.maxTouchPoints > 0) {
    return { facing: isFront ? 'environment' : 'user' };
  }
  return { id: ids[(ids.indexOf(id) + 1) % ids.length] };
}

export function LiveCamera(props: LiveCameraProps) {
  const { kinds, onShot, onEnd, close, onChooseFiles, onFail } = props;
  const video = useRef<HTMLVideoElement>(null);
  const mainButton = useRef<HTMLButtonElement>(null);
  const [wanted, setWanted] = useState(lastUsed.camera);
  const [seconds, setSeconds] = useState(lastUsed.seconds);
  const camera = useCamera(video, wanted, onFail);
  const isCrooked = useTilt();
  const beeps = useBeeps();
  useScreenAwake();
  const onBroken = () => onFail('busy');
  const run = usePhotoRun({ video, kinds, seconds, beeps, onShot, onEnd, onBroken });
  const { phase, still } = run;
  const kind = kinds[run.index];
  const hint = usePoseHint(video, camera, phase, kind);
  const fault = still?.faults[0];

  useEffect(() => {
    mainButton.current?.focus({ preventScroll: true });
  }, [!camera, phase === 'fix']);
  useEffect(() => {
    if (!camera) {
      run.stop();
    }
  }, [camera]);

  const stopThen = (next: () => void) => () => {
    run.stop();
    next();
  };
  const changeTimer = () => {
    lastUsed.seconds = seconds === 5 ? 10 : 5;
    setSeconds(lastUsed.seconds);
  };
  const flip = stopThen(() => {
    lastUsed.camera = chooseNextCamera(camera!);
    setWanted(lastUsed.camera);
  });

  return (
    <div className="grid h-full grid-rows-[auto_auto_minmax(0,1fr)_auto] bg-black pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] text-white select-none [@media(max-height:480px)]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] [@media(max-height:480px)]:grid-rows-[auto_minmax(0,1fr)]">
      <CameraBar kinds={kinds} index={run.index} close={stopThen(close)} />
      {/* read from the other side of the room */}
      <p
        role="status"
        className="flex h-14 items-center justify-center gap-2 px-2 text-center sm:h-20 text-[min(11vw,6.5vh,3.25rem)] leading-none font-medium whitespace-nowrap [@media(max-height:480px)]:col-start-1 [@media(max-height:480px)]:row-start-2 [@media(max-height:480px)]:h-full [@media(max-height:480px)]:text-[min(4.6vw,2.5rem)] [@media(max-height:480px)]:whitespace-normal"
      >
        {phase === 'done' && !fault && <Icon name="ok" size={36} stroke="#4ade80" />}
        {writeInstruction({ ...run, hasPicture: !!camera, kind, hint, isCrooked, fault })}
      </p>
      <Viewfinder
        video={video}
        kind={kind}
        phase={phase}
        hasPicture={!!camera}
        isFront={camera?.isFront}
        stillUrl={still?.url}
        isInPlace={hint === 'fits' && (kind === 'front' || kind === 'back')}
        secondsLeft={run.secondsLeft}
      />
      <CameraControls
        mainButton={mainButton}
        run={run}
        seconds={seconds}
        hasPicture={!!camera}
        canFlip={!!camera && camera.ids.length > 1}
        onChooseFiles={stopThen(onChooseFiles)}
        onChangeTimer={changeTimer}
        onFlip={flip}
      />
    </div>
  );
}

interface CameraBarProps {
  kinds: Kind[];
  index: number;
  close: () => void;
}

/** Close, how far it is, and the sound. */
function CameraBar({ kinds, index, close }: CameraBarProps) {
  const [isMuted, setIsMuted] = useState(lastUsed.isMuted);
  const toggleSound = () => {
    lastUsed.isMuted = !isMuted;
    setIsMuted(!isMuted);
  };
  return (
    <div className="flex h-12 items-center justify-between px-1">
      <CameraTool icon="close" name="Close" onClick={close} />
      {kinds.length > 1 && (
        <span className="flex gap-1.5" role="img" aria-label={`${index + 1} of ${kinds.length}`}>
          {kinds.map((kind, position) => (
            <span
              key={kind}
              className={`h-1 w-7 rounded-full ${position <= index ? 'bg-white' : 'bg-white/30'}`}
            />
          ))}
        </span>
      )}
      <CameraTool
        icon={isMuted ? 'mute' : 'sound'}
        name={isMuted ? 'Sound on' : 'Sound off'}
        onClick={toggleSound}
      />
    </div>
  );
}
