// The button that starts a load, and settings of the machine that stay on one line.
import type { LoadKey } from '../../../../shared/logic.ts';

export const getStartIcon = (load: LoadKey) =>
  load === 'clean' || load === 'wipe' ? ('ok' as const) : ('washing' as const);

export function getStartWord(load: LoadKey) {
  if (load === 'clean') {
    return 'Dropped off';
  }
  return load === 'wipe' ? 'Done' : 'Start wash';
}

/** Never breaks inside these words. */
export const keepOnOneLine = (text: string) => text.replaceAll(' ', '\u00a0');

/** "1 h 30" stays on one line. */
export const keepTimesTogether = (text: string) =>
  text.replace(/\d+ (h|min)( \d+)?/g, keepOnOneLine).replaceAll(' ·', '\u00a0·');
