import { type RefObject, useEffect, useRef, useState } from 'react';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { cn } from '../../../lib/cn.ts';
import type { Kind } from '../../../lib/pose/index.ts';
import { isTilted } from '../../../lib/pose/index.ts';
import { PoseGuide } from '../PoseOutline.tsx';
import type { BodyShot } from './body-shot.ts';
import { CameraControls } from './CameraControls.tsx';
import { CameraTool } from './CameraTool.tsx';
import { type Phase, writeInstruction } from './camera-phase.ts';
import type { CameraProblem } from './camera-problem.ts';
import { lastUsed, type WantedCamera } from './camera-settings.ts';
import type { Camera } from './open-camera.ts';
import { openCamera } from './open-camera.ts';
import { useBeeps } from './use-beeps.ts';
import { usePhotoRun } from './use-photo-run.ts';
import { usePoseHint } from './use-pose-hint.ts';

const FILLING = 'absolute inset-0 size-full object-cover';
/** The front camera is shown like a mirror. */
const MIRRORED = '-scale-x-100';

interface ViewfinderProps {
  video: RefObject<HTMLVideoElement | null>;
  kind: Kind;
  phase: Phase;
  hasPicture: boolean;
  isFront?: boolean;
  /** The picture just taken, over the live one. */
  stillUrl?: string;
  isInPlace: boolean;
  secondsLeft: number;
}

/** The live picture with the outline to stand in, and the seconds that are left. */
const Viewfinder = ({
  video,
  kind,
  phase,
  hasPicture,
  isFront,
  stillUrl,
  isInPlace,
  secondsLeft,
}: ViewfinderProps) => (
  <div className="grid min-h-0 place-items-center [container-type:size] [@media(max-height:480px)]:col-start-2 [@media(max-height:480px)]:row-span-2 [@media(max-height:480px)]:row-start-1 [@media(max-height:480px)]:w-[66vh]">
    <div className="relative aspect-[2/3] w-[min(100cqw,66.666cqh)] overflow-hidden bg-neutral-900 [container-type:size]">
      <video
        ref={video}
        playsInline
        muted
        autoPlay
        aria-hidden="true"
        className={cn(FILLING, isFront && MIRRORED, !hasPicture && 'opacity-0')}
      />
      {stillUrl && <img src={stillUrl} alt="" className={cn(FILLING, isFront && MIRRORED)} />}
      {phase !== 'done' && phase !== 'check' && (
        <PoseGuide kind={kind} isMirrored={!hasPicture || isFront} isInPlace={isInPlace} />
      )}
      {!hasPicture && (
        <span className="absolute inset-0 grid place-items-center [&_*]:text-white">
          <Spinner />
        </span>
      )}
      {phase === 'count' && <Countdown kind={kind} seconds={secondsLeft} />}
      {phase === 'shoot' && (
        <span className="absolute inset-0 animate-out bg-white duration-500 fade-out fill-mode-forwards motion-reduce:hidden" />
      )}
    </div>
  </div>
);

/** Large in the middle, but never over a face. */
const Countdown = ({ kind, seconds }: { kind: Kind; seconds: number }) => (
  <span
    role="timer"
    aria-live="assertive"
    className={`absolute inset-0 grid justify-items-center leading-none font-medium tabular-nums [text-shadow:0_0_.08em_rgb(0_0_0/.55)] ${kind === 'face' ? 'items-end pb-[3cqh] text-[28cqh]' : 'items-center text-[46cqh]'}`}
  >
    {seconds}
  </span>
);

// What the phone itself does while somebody stands in front of it.

/** Keep the screen on. */
function useScreenAwake() {
  useEffect(() => {
    let isOver = false;
    let lock: WakeLockSentinel | null = null;
    const request = async () => {
      if (isOver || document.hidden || (lock && !lock.released)) {
        return;
      }
      try {
        // older browsers have no wake lock at all
        const wakeLock: WakeLock | undefined = navigator.wakeLock;
        const granted = (await wakeLock?.request('screen')) ?? null;
        if (isOver) {
          granted?.release();
        } else {
          lock = granted;
        }
      } catch {
        // not supported
      }
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      isOver = true;
      document.removeEventListener('visibilitychange', request);
      lock?.release();
    };
  }, []);
}

/** iPhones ask before they tell which way they are held. */
function canReadTilt() {
  const orientation = globalThis.DeviceOrientationEvent as
    | { requestPermission?: unknown }
    | undefined;
  return !!orientation && typeof orientation.requestPermission !== 'function';
}

const MOST_COUNTED = 20;
const TILTED_FROM = 12;

/** Is the phone crooked? Only where the browser tells without asking; an iPhone would put a question in the way. */
function useTilt() {
  const [isCrooked, setIsCrooked] = useState(false);
  useEffect(() => {
    if (!canReadTilt()) {
      return;
    }
    // a short movement does not count
    let count = 0;
    const handleOrientation = ({ beta, gamma }: DeviceOrientationEvent) => {
      if (beta === null || gamma === null) {
        return;
      }
      count = isTilted(beta, gamma) ? Math.min(MOST_COUNTED, count + 1) : Math.max(0, count - 2);
      setIsCrooked(count > TILTED_FROM);
    };
    addEventListener('deviceorientation', handleOrientation);
    return () => removeEventListener('deviceorientation', handleOrientation);
  }, []);
  return isCrooked;
}

/** The camera, on only while this is on screen and the page is in front. */
function useCamera(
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

interface LiveCameraProps {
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
