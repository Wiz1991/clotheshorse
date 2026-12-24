// The washing machine and the dryer in words, and their addresses on the server.
import type { Dryness, Machine, Programme } from '../../../../shared/types.ts';
import { degrees } from '../../../../shared/washing.ts';
import { joinNotes } from './wash-text.ts';

/** The washing machine, which may dry as well, or a dryer that stands beside it. */
export type Which = 'machine' | 'dryer';

export const MACHINE_NAMES: Record<Which, string> = {
  machine: 'Washing machine',
  dryer: 'Tumble dryer',
};

export const DRYNESS_NAMES: Record<Dryness, string> = {
  iron: 'Iron dry',
  cupboard: 'Cupboard dry',
  extra: 'Extra dry',
  time: 'Timed',
};

/** The address of everything about one of the two. */
export const getMachineUrl = (of: Which, path = '') =>
  `/api/machine${path}${of === 'dryer' ? '?of=dryer' : ''}`;

export const getMachineName = ({ brand, model }: Pick<Machine, 'brand' | 'model'>) =>
  `${brand} ${model}`.trim();

function describeTemperatures({ temps }: Programme) {
  if (!temps.length) {
    return '';
  }
  const lowest = temps[0];
  const highest = degrees(temps.at(-1)!);
  if (temps.length === 1) {
    return highest;
  }
  return lowest ? `${lowest} to ${highest}` : `Up to ${highest}`;
}

/** "30 to 60°, 1200 rpm, 4 kg", "Low heat, 3 kg" */
export function describeProgramme(programme: Programme) {
  const { name, use, level, action, spin, kg } = programme;
  const load = kg && `${kg} kg`;
  if (use === 'other') {
    return 'Not a wash';
  }
  if (use === 'dry') {
    const dryness = level && DRYNESS_NAMES[level];
    const isInName = dryness?.toLowerCase() === name.toLowerCase();
    return joinNotes([
      !isInName && dryness,
      action === 'normal' ? 'Normal heat' : 'Low heat',
      load,
    ]);
  }
  return joinNotes([describeTemperatures(programme), spin && `${spin} rpm`, load]);
}
