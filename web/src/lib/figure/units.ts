export type Unit = 'cm' | 'in';

/** To the nearest quarter, as on a tape measure. */
const toInches = (cm: number) => Math.round((cm / 2.54) * 4) / 4;
const toMillimetre = (cm: number) => Math.round(cm * 10) / 10;

export const formatLength = (cm: number, unit: Unit) =>
  unit === 'in' ? `${toInches(cm)} in` : `${toMillimetre(cm)} cm`;

/** A length with its sign in front: "+2 cm", "−0.5 in". */
export function formatDifference(cm: number, unit: Unit): string {
  const value = unit === 'in' ? toInches(cm) : toMillimetre(cm);
  return `${signOf(value)}${Math.abs(value)} ${unit}`;
}

function signOf(value: number): string {
  if (value > 0) {
    return '+';
  }
  return value < 0 ? '−' : '';
}
