import type { RefObject } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { CameraTool } from './CameraTool.tsx';
import type { FaultAnswer, PhotoRun } from './use-photo-run.ts';

export interface CameraControlsProps {
  /** Gets the focus. */
  mainButton: RefObject<HTMLButtonElement | null>;
  run: Pick<PhotoRun, 'phase' | 'start' | 'stop' | 'answerFault'>;
  /** Of the timer. */
  seconds: number;
  hasPicture: boolean;
  canFlip: boolean;
  onChooseFiles: () => void;
  onChangeTimer: () => void;
  onFlip: () => void;
}

export const CameraControls = (props: CameraControlsProps) => (
  <div className="flex h-24 items-center justify-center gap-3 px-3 sm:gap-8 [@media(max-height:480px)]:col-start-3 [@media(max-height:480px)]:row-span-2 [@media(max-height:480px)]:row-start-1 [@media(max-height:480px)]:h-full [@media(max-height:480px)]:flex-col [@media(max-height:480px)]:gap-2">
    {props.run.phase === 'fix' ? (
      <FaultButtons mainButton={props.mainButton} onAnswer={props.run.answerFault} />
    ) : (
      <CameraButtons {...props} />
    )}
  </div>
);

function CameraButtons({
  mainButton,
  run,
  seconds,
  hasPicture,
  canFlip,
  onChooseFiles,
  onChangeTimer,
  onFlip,
}: CameraControlsProps) {
  const isRunning = run.phase !== 'ready';
  return (
    <>
      <CameraTool
        icon="photo"
        name="Choose photos"
        onClick={onChooseFiles}
        isDisabled={isRunning}
      />
      <CameraTool name={`Timer, ${seconds} seconds`} onClick={onChangeTimer} isDisabled={isRunning}>
        {seconds} s
      </CameraTool>
      <button
        ref={mainButton}
        type="button"
        disabled={!hasPicture}
        onClick={isRunning ? run.stop : run.start}
        className={`grid size-18 place-items-center rounded-full border-2 border-white text-[15px] font-medium outline-offset-4 outline-white disabled:opacity-40 ${isRunning ? '' : 'bg-white text-black'}`}
      >
        {isRunning ? 'Stop' : 'Start'}
      </button>
      <CameraTool
        icon="flip"
        name="Switch camera"
        onClick={onFlip}
        isDisabled={isRunning || !canFlip}
      />
      <span className="w-12" aria-hidden="true" />
    </>
  );
}

interface FaultButtonsProps {
  mainButton: RefObject<HTMLButtonElement | null>;
  onAnswer: (answer: FaultAnswer) => void;
}

/** The picture just taken has a fault. */
const FaultButtons = ({ mainButton, onAnswer }: FaultButtonsProps) => (
  <>
    <Button
      ref={mainButton}
      variant="outline"
      className="min-w-28 border-white/50 bg-black text-white hover:bg-white/10 hover:text-white dark:border-white/50 dark:bg-black"
      onClick={() => onAnswer('again')}
    >
      Retake
    </Button>
    <Button
      className="min-w-28 bg-white text-black hover:bg-white/90"
      onClick={() => onAnswer('use')}
    >
      Use
    </Button>
  </>
);
