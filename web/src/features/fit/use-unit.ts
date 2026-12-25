// Centimetres or inches is a habit of the reader, so it stays on this device.
import { create } from 'zustand';
import type { Unit } from '../../lib/figure/index.ts';
import { readStored, writeStored } from '../../lib/stored.ts';

const STORAGE_KEY = 'dresser.unit';

export const useUnit = create<Unit>(() => (readStored(STORAGE_KEY) === 'in' ? 'in' : 'cm'));

export function setUnit(unit: Unit) {
  useUnit.setState(unit);
  writeStored(STORAGE_KEY, unit);
}
