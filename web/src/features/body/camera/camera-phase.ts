import type { Fault } from '../../../../../shared/pose.ts';
import { FAULT, type Kind, POSES } from '../../../lib/pose/index.ts';
import type { PoseHint } from './use-pose-hint.ts';

export type Phase = 'ready' | 'count' | 'shoot' | 'check' | 'done' | 'fix';

export interface CameraMoment {
  hasPicture: boolean;
  phase: Phase;
  kind: Kind;
  secondsLeft: number;
  hint: PoseHint;
  isCrooked: boolean;
  /** Why the pose is taken again. */
  retryFault: Fault | null;
  /** What is wrong with the picture just taken. */
  fault?: Fault;
}

/** What gets in the way of a good photo and can be helped now. */
function findCorrection({ hint, isCrooked }: CameraMoment) {
  if (isCrooked) {
    return 'Straighten phone';
  }
  return hint === 'fits' ? null : hint;
}

/** One instruction of up to three words, read from the other side of the room. */
export function writeInstruction(moment: CameraMoment): string {
  const { hasPicture, phase, kind, secondsLeft, hint, retryFault, fault } = moment;
  const pose = POSES[kind];
  const step = retryFault ? FAULT[retryFault][0] : pose.say;
  if (!hasPicture) {
    return 'Allow camera';
  }
  switch (phase) {
    case 'ready':
      return findCorrection(moment) ?? pose.name;
    case 'count': {
      const isPlaced = secondsLeft < 3 || (hint === 'fits' && kind === 'front');
      return findCorrection(moment) ?? (isPlaced ? 'Stand still' : step);
    }
    case 'shoot':
      return 'Stand still';
    case 'check':
      return 'Checking';
    case 'fix':
      return step;
    case 'done':
      return fault ? FAULT[fault][1] : 'Done';
  }
}
