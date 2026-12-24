import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { cn } from '../../../lib/cn.ts';
import type { Kind } from '../../../lib/pose/index.ts';
import type { BodyShots } from './body-shot.ts';
import { type CameraProblem, hasCameraAccess, isFinal, PROBLEM_TEXTS } from './camera-problem.ts';
import { ShotCard } from './ShotCard.tsx';

export interface ShotReviewProps {
  kinds: Kind[];
  shots: BodyShots;
  /** What is being checked or saved. */
  busy: Kind | 'save' | null;
  problem: CameraProblem | null;
  /** The buttons choose files, instead of opening the camera. */
  isChoosingFiles: boolean;
  onToggleFiles: () => void;
  onRetryCamera: () => void;
  onRetake: (kind: Kind) => void;
  onChooseFile: (kind: Kind, file?: File) => void;
  onSave: () => void;
  close: () => void;
}

/** One box for each pose, before anything is saved. */
export function ShotReview(props: ShotReviewProps) {
  const { kinds, shots, busy, problem, isChoosingFiles, close } = props;
  const taken = Object.values(shots);
  const hasFaults = taken.some(shot => shot.faults.length);
  return (
    <div className="mx-auto grid h-full w-full max-w-3xl grid-rows-[auto_minmax(0,1fr)_auto] pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
      <div className="flex h-14 items-center gap-1 px-2 sm:px-4">
        <Button variant="ghost" size="icon" aria-label="Close" title="Close" onClick={close}>
          <Icon name="close" />
        </Button>
        <h1 className="text-lg font-medium">Photos</h1>
      </div>
      <div className="overflow-y-auto px-4 pt-2 pb-6 sm:px-6">
        {problem && <ProblemLine problem={problem} onRetry={props.onRetryCamera} />}
        <ul
          className={cn(
            'grid gap-x-2 gap-y-6 sm:gap-x-4',
            kinds.length > 1 ? 'grid-cols-3' : 'mx-auto max-w-60',
          )}
        >
          {kinds.map(kind => (
            <ShotCard
              key={kind}
              kind={kind}
              shot={shots[kind]}
              isBusy={busy === kind}
              isChoosingFiles={isChoosingFiles}
              hasRoomForFault={hasFaults}
              onRetake={() => props.onRetake(kind)}
              onChooseFile={file => props.onChooseFile(kind, file)}
            />
          ))}
        </ul>
      </div>
      <div className="flex items-center justify-between gap-3 border-t px-4 py-3 sm:px-6">
        {hasCameraAccess() && problem !== 'none' ? (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 font-normal"
            onClick={props.onToggleFiles}
          >
            {isChoosingFiles ? 'Use camera' : 'Choose photos'}
          </Button>
        ) : (
          <span />
        )}
        <Button disabled={!taken.length || !!busy} onClick={props.onSave}>
          {busy === 'save' ? <Spinner label="Saving" /> : 'Save'}
        </Button>
      </div>
    </div>
  );
}

interface ProblemLineProps {
  problem: CameraProblem;
  onRetry: () => void;
}

const ProblemLine = ({ problem, onRetry }: ProblemLineProps) => (
  <div className="mb-4 flex min-h-11 items-center justify-between gap-4 text-sm" role="status">
    <span>{PROBLEM_TEXTS[problem]}</span>
    {!isFinal(problem) && (
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    )}
  </div>
);
