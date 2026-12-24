/** Why there is no live picture. */
export type CameraProblem = 'blocked' | 'none' | 'busy' | 'https';

export const PROBLEM_TEXTS: Record<CameraProblem, string> = {
  blocked: 'Camera is blocked',
  none: 'No camera found',
  busy: 'Camera is in use',
  https: 'Camera needs https',
};

/** What cannot be helped by trying again. */
export const isFinal = (problem: CameraProblem) => problem === 'https' || problem === 'none';

// missing on a page without https
export const hasCameraAccess = () => !!navigator.mediaDevices?.getUserMedia;

export function findProblem(error: unknown): CameraProblem {
  switch ((error as Error).name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'blocked';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'none';
    default:
      return 'busy';
  }
}
