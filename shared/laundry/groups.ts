// Sorts what goes in the drum into groups that are safe together.
import { mustWashAlone } from '../care-rules.ts';
import type { Item } from '../types.ts';
import { actionOf, clothOf, isDark, isDenim, isPale, losesDye } from './cloths.ts';
import { LOADS, type LoadKey } from './loads.ts';
import { safeFor, targetOf, type Washer } from './programmes.ts';
import { weigh } from './weight.ts';

export interface Group {
  cls: string;
  shade: 'dark' | 'light';
  items: Item[];
  /** the one garment in it, whose label wants a wash of its own */
  alone?: string;
}
/** Zips and heavy cloth stay away from fine things. */
const ROUGH = ['jeans', 'hoodie', 'overshirt', 'jacket', 'sweats'];

/** Groups for everything in the drum, in the order of their first piece. */
export function groupsFor(items: Item[], washer: Washer): Group[] {
  const groups = separatePale(byClothAndShade(items)).filter(group => group.items.length);
  while (joinTwo(groups, items, washer)) {
    // until no two of them may share a wash any more
  }
  const placeOf = (group: Group) => items.indexOf(group.items[0]);
  return groups.sort((one, other) => placeOf(one) - placeOf(other));
}

function byClothAndShade(items: Item[]): Group[] {
  const groups: Group[] = [];
  for (const item of items) {
    const cloth = clothOf(item);
    const cls = cloth === 'cotton' && actionOf(item) !== 'normal' ? 'synthetic' : cloth;
    const shade = isDark(item) ? 'dark' : 'light';
    if (mustWashAlone(item)) {
      groups.push({ cls, shade, items: [item], alone: item.id });
    } else {
      addTo(groups, cls, shade, [item]);
    }
  }
  return groups;
}
function addTo(groups: Group[], cls: string, shade: Group['shade'], items: Item[]) {
  const same = groups.find(group => !group.alone && group.cls === cls && group.shade === shade);
  if (same) {
    same.items.push(...items);
  } else {
    groups.push({ cls, shade, items });
  }
}

/** Paler colours stay away from anything that gives off dye. */
function separatePale(groups: Group[]): Group[] {
  // wool never shares a wash with the others, so their dye does not matter to it
  const canGetDye = (group: Group) =>
    group.items.some(losesDye) ||
    (group.cls !== 'wool' &&
      groups.some(
        other =>
          !other.alone &&
          other.shade === group.shade &&
          other.cls !== 'wool' &&
          other.items.some(losesDye),
      ));
  for (const group of groups.filter(one => !one.alone && one.shade === 'dark')) {
    const pale = canGetDye(group) ? group.items.filter(isPale) : [];
    if (pale.length) {
      group.items = group.items.filter(item => !pale.includes(item));
      addTo(groups, group.cls, 'light', pale);
    }
  }
  return groups;
}

function mayShare(one: Group, other: Group) {
  const classes = [one.cls, other.cls];
  if (one.alone || other.alone || one.shade !== other.shade) {
    return false;
  }
  if (classes.includes('outdoor') || classes.includes('down')) {
    return false;
  }
  if (classes.includes('wool') && !classes.every(cls => cls === 'wool' || cls === 'silk')) {
    return false;
  }
  const isFineWithRough =
    (classes.includes('delicate') || classes.includes('silk')) &&
    [...one.items, ...other.items].some(item => ROUGH.includes(item.type));
  return !isFineWithRough && Math.abs(targetOf(one.items) - targetOf(other.items)) < 20;
}
/** Small groups share a wash when one programme is safe for all of it and it fits. */
function joinTwo(groups: Group[], items: Item[], washer: Washer) {
  const weightOf = (group: Group) => weigh(group.items);
  const pairs = groups
    .flatMap((one, index) =>
      groups
        .slice(index + 1)
        .filter(other => mayShare(one, other))
        .map(other => ({ one, other })),
    )
    .sort((a, b) => weightOf(a.one) + weightOf(a.other) - weightOf(b.one) - weightOf(b.other));
  for (const { one, other } of pairs) {
    const all = items.filter(item => one.items.includes(item) || other.items.includes(item));
    const setting = safeFor(washer, all)[0];
    if (!setting || (setting.max && weigh(all) > setting.max)) {
      continue;
    }
    const [big, small] = weightOf(one) >= weightOf(other) ? [one, other] : [other, one];
    big.items = all;
    groups.splice(groups.indexOf(small), 1);
    return true;
  }
  return false;
}

export function keyOf({ cls, shade, items }: Group): LoadKey {
  if (cls === 'wool') {
    return 'wool';
  }
  const isAllFine = items.every(item => ['delicate', 'silk'].includes(clothOf(item)));
  return isAllFine ? 'delicate' : shade;
}

/** What a group is called, so that no two sound the same. */
export function nameOf(group: Group, all: Group[]): string {
  if (group.alone) {
    return 'Wash separately';
  }
  const key = keyOf(group);
  const others = all.filter(other => other !== group && !other.alone && keyOf(other) === key);
  if (key === 'wool' || key === 'delicate') {
    const isSilk = group.items.every(item => clothOf(item) === 'silk');
    const name = isSilk ? 'Silk' : LOADS[key].name;
    const hasOtherShade = others.some(other => other.shade !== group.shade);
    return hasOtherShade
      ? `${group.shade === 'dark' ? 'Dark' : 'Light'} ${name.toLowerCase()}`
      : name;
  }
  const cloths = new Set(group.items.map(clothOf));
  if (cloths.size === 1 && cloths.has('down')) {
    return 'Down';
  }
  if (cloths.size === 1 && cloths.has('outdoor')) {
    return 'Outdoor';
  }
  const hasSibling = others.some(
    other => other.shade === group.shade && !['outdoor', 'down'].includes(other.cls),
  );
  if (hasSibling && group.cls !== 'cotton') {
    const isFine = cloths.has('delicate') || cloths.has('silk');
    return `${isFine ? 'Delicate' : 'Gentle'} ${LOADS[key].name.toLowerCase()}`;
  }
  return group.items.length > 1 && group.items.every(isDenim) ? 'Jeans' : LOADS[key].name;
}
