// How far somebody is with the first steps. It stays in the tab, so a look at something else or a reload loses nothing.
import type { FitDraft } from './fit-draft.ts';

export const STEP_COUNT = 5;
const STORAGE_KEY = 'dresser.welcome';

export interface WelcomeProgress {
  who: string;
  step: number;
  /** What was typed in the step Fit and not saved yet. */
  fit?: FitDraft;
}

export function readProgress(who: string): WelcomeProgress {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY) ?? 'null';
    const progress = JSON.parse(stored) as WelcomeProgress | null;
    if (progress?.who === who && progress.step >= 1 && progress.step <= STEP_COUNT) {
      return progress;
    }
  } catch {
    /* starts again */
  }
  return { who, step: 1 };
}

export function keepProgress(progress: WelcomeProgress) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* private window */
  }
}

export function forgetProgress() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private window */
  }
}
