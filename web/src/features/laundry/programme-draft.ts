// The rules of the form for one programme: what a new one starts with, what can be chosen, and what is saved.
import type { Machine, Programme } from '../../../../shared/types.ts';
import type { Which } from './machine-text.ts';

const TEMPERATURES = [0, 20, 30, 40, 60, 90];
const SPINS = [0, 400, 600, 800, 1000, 1200, 1400, 1600];

const sortNumbers = (numbers: number[]) => [...new Set(numbers)].sort((a, b) => a - b);

/** Everything but a dryer programme has water, a temperature and a spin. */
export const canWash = ({ use }: Programme) => use !== 'dry';
export const canDry = ({ use }: Programme) => use === 'dry' || use === 'washdry';

export const createProgramme = (of: Which): Programme => ({
  id: `p${Date.now().toString(36)}`,
  name: '',
  use: of === 'dryer' ? 'dry' : 'wash',
  fabrics: [],
  action: 'normal',
  temps: [],
  unsure: [],
  by: 'you',
});

export const toggleIn = <Value>(list: Value[], value: Value) =>
  list.includes(value) ? list.filter(other => other !== value) : [...list, value];

export const listTemperatures = ({ temps }: Programme) => sortNumbers([...TEMPERATURES, ...temps]);

export function listSpins({ spins }: Machine, { spin }: Programme) {
  const known = spins.length ? spins : SPINS;
  return sortNumbers(spin === undefined ? known : [...known, spin]);
}

export function canSave(programme: Programme) {
  if (!programme.name.trim()) {
    return false;
  }
  if (programme.use === 'other') {
    return true;
  }
  return programme.fabrics.length > 0 && (!canWash(programme) || programme.temps.length > 0);
}

/** Without what does not belong to its use. Saving says that the figures are right. */
export const finishProgramme = (programme: Programme): Programme => ({
  ...programme,
  name: programme.name.trim(),
  temps: canWash(programme) ? [...programme.temps].sort((a, b) => a - b) : [],
  spin: canWash(programme) ? programme.spin : undefined,
  level: canDry(programme) ? programme.level : undefined,
  unsure: [],
});
