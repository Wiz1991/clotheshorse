import type { RefObject } from 'react';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { cn } from '../../../lib/cn.ts';
import type { Kind } from '../../../lib/pose/index.ts';
import { PoseGuide } from '../PoseOutline.tsx';
import type { Phase } from './camera-phase.ts';

const FILLING = 'absolute inset-0 size-full object-cover';
/** The front camera is shown like a mirror. */
const MIRRORED = '-scale-x-100';

export interface ViewfinderProps {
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
export const Viewfinder = ({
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
