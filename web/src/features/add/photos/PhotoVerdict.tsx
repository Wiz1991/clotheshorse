import { Spinner } from '../../../components/ui/Spinner.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import type { QueuedPhoto } from '../photo-queue/index.ts';
import { describePhoto, needsDecision } from './shot-words.ts';

function getMark(photo: QueuedPhoto, problem: string) {
  if (!problem) {
    return 'ok';
  }
  return needsDecision(photo) ? 'bad' : 'warn';
}

/** The result of the check, in one line. */
export function PhotoVerdict({ photo }: { photo: QueuedPhoto }) {
  if (photo.state === 'checking') {
    return <Spinner label="Checking" />;
  }
  const problem = describePhoto(photo);
  return (
    <p className="flex items-center gap-2 text-sm" role={needsDecision(photo) ? 'alert' : 'status'}>
      <StateIcon state={getMark(photo, problem)} />
      {problem || 'Looks good'}
    </p>
  );
}
