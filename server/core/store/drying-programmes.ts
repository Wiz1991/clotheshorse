import type { Machine, Programme } from '../../../shared/types.ts';

/** A washer-dryer dries less than it washes. This is a careful share of it. */
const WASHER_DRYER_SHARE = 0.6;
/** Anything gentler than a normal programme takes about half. */
const GENTLE_SHARE = 0.5;

/** The drying programmes of the dryer and the washer-dryer. Where the manual gives no load, a careful share of what the machine takes. */
export const dryingProgrammes = (machines: {
  dryer: Machine | null;
  washer: Machine | null;
}): Programme[] => [
  // the prefix is the name under which the machine is stored
  ...programmesOf(machines.dryer, 'dryer', 1),
  ...programmesOf(machines.washer, 'machine', WASHER_DRYER_SHARE),
];

function programmesOf(machine: Machine | null, prefix: string, driesShare: number): Programme[] {
  const most = machine?.dryKg ?? (machine?.kg && machine.kg * driesShare);
  const drying = (machine?.programmes ?? []).filter(programme => programme.use === 'dry');
  return drying.map(programme => {
    const share = programme.action === 'normal' ? 1 : GENTLE_SHARE;
    const load = programme.kg ?? (most && most * share);
    return {
      ...programme,
      id: `${prefix}:${programme.id}`,
      ...(load && { kg: toTenths(Math.min(load, machine?.dryKg ?? load)) }),
    };
  });
}

const toTenths = (kg: number) => Math.round(kg * 10) / 10;
