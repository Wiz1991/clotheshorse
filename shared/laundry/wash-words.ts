// A wash in words, in the order one does it at the machine.
import { CARE_RULES, hasRule } from '../care-rules.ts';
import type { Item } from '../types.ts';
import type { Tumble } from './dryer.ts';
import { LOADS } from './loads.ts';
import type { Setting } from './programmes.ts';
import type { Wash } from './washes.ts';

export const degrees = (temp: number) => (temp ? `${temp}°` : 'Cold');
/** "45 min", "2 h 20" */
export const minutesText = (minutes: number) => {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest}` : ''}`;
};
export function settingOf({ programme, temp, spin }: Setting): string[] {
  const words = [programme.name, degrees(temp)];
  if (spin !== undefined) {
    words.push(spin ? `${spin} rpm` : 'No spin');
  }
  if (programme.minutes) {
    words.push(minutesText(programme.minutes));
  }
  return words.filter(Boolean);
}
function usualCycle({ k, cls, action }: Wash) {
  if (k === 'wool') {
    return 'Wool cycle';
  }
  if (cls === 'delicate' || cls === 'silk') {
    return 'Delicate cycle';
  }
  return action === 'normal' ? 'Cotton cycle' : 'Gentle cycle';
}
/** What to select, in the order one does it at the machine: programme, temperature, spin, time. Without a machine on file the same in general, from the labels. */
export function selectOf(wash: Wash): string[] {
  if (wash.set) {
    return settingOf(wash.set);
  }
  if (wash.k === 'clean' || wash.k === 'wipe') {
    return [LOADS[wash.k].how];
  }
  if (wash.k === 'hand' || wash.none) {
    return ['By hand', `up to ${wash.temp ?? 30}°`];
  }
  return [usualCycle(wash), degrees(wash.temp ?? 30), `up to ${wash.spin} rpm`];
}
/** "Easy Care · 30° · 800 rpm · 1 h 50" */
export const settingText = (wash: Wash) => selectOf(wash).join(' · ');

/** "Cupboard Dry · 1 h 50", or "Tumble dry low" while no drying programmes are on file. */
export function tumbleText({ programme, heat }: Tumble, times = 1) {
  if (!programme) {
    return heat > 1 ? 'Tumble dry' : 'Tumble dry low';
  }
  const each = programme.minutes && minutesText(programme.minutes);
  return [programme.name, each && (times > 1 ? `${times} × ${each}` : each)]
    .filter(Boolean)
    .join(' · ');
}
const uncap = (text: string) => text[0].toLowerCase() + text.slice(1);
/** What comes after the wash, one short line each: "Then Cupboard Dry · 1 h 50", "Hang 2". `isWashed`: the wash is done. */
export function dryOf(wash: Wash, isWashed = false): string[] {
  const { k, tumble, hang, flat, items } = wash;
  if (k === 'clean' || k === 'wipe') {
    return [];
  }
  const turns = [...Map.groupBy(tumble, ({ programme }) => programme?.id ?? '').values()];
  const lines = turns.map((same, index) => {
    const text = tumbleText(same[0], same.length);
    if (index || isWashed) {
      return text;
    }
    return `Then ${same[0].programme ? text : uncap(text)}`;
  });
  if (hang.length) {
    lines.push(turns.length || flat.length ? `Hang ${hang.length}` : 'Hang dry');
  }
  if (flat.length) {
    lines.push(turns.length || hang.length ? `Dry flat ${flat.length}` : 'Dry flat');
  }
  return [...lines, ...dryingRules(items)];
}
/** What labels ask for while things dry: "Dry inside out", or "Dry inside out 2" when only some of the load want it. */
const dryingRules = (items: Item[]) =>
  (['dry-inside-out', 'shade', 'reshape'] as const).flatMap(rule => {
    const count = items.filter(item => hasRule(item, rule)).length;
    return count ? [CARE_RULES[rule] + (count < items.length ? ` ${count}` : '')] : [];
  });
