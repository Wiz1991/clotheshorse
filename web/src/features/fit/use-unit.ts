// Centimetres or inches is a habit of the reader, so it stays on this device.
import { useSyncExternalStore } from 'react';
import type { Unit } from '../../lib/figure/index.ts';

const STORAGE_KEY = 'dresser.unit';
const listeners = new Set<() => void>();
let unit: Unit | null = null;

function loadUnit(): Unit {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'in' ? 'in' : 'cm';
  } catch {
    return 'cm';
  }
}

function getUnit(): Unit {
  unit ??= loadUnit();
  return unit;
}

export function setUnit(next: Unit) {
  unit = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // private window
  }
  for (const notify of listeners) {
    notify();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useUnit = () => useSyncExternalStore(subscribe, getUnit);
