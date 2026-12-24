// What washes together, on which programme, and how, and what may go in the dryer afterwards. Pure rules, used by server and web.
// Limits come from the care symbols (GINETEX, ISO 3758) and from the manual of the machine. A label is a maximum: cooler, gentler and emptier is always allowed.
// Only an index: every rule lives in the file of its subject.

export { actionOf, type Cloth, clothOf, unknown } from './laundry/cloths.ts';
export { dryersFor, drying, heatOf, type Tumble, tumbles } from './laundry/dryer.ts';
export { IRON, ironing } from './laundry/ironing.ts';
export { type Setting, safeFor } from './laundry/programmes.ts';
export type { Tip } from './laundry/wash-advice.ts';
export {
  degrees,
  dryOf,
  minutesText,
  selectOf,
  settingOf,
  settingText,
  tumbleText,
} from './laundry/wash-words.ts';
export { changed, type Wash, washes } from './laundry/washes.ts';
export { weigh } from './laundry/weight.ts';
