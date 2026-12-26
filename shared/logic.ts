// Wardrobe rules: laundry, outfits, trips, gaps, fit. Pure functions, no I/O, used by both server and web.
// Only an index: every rule lives in the file of its subject.

export { after, isWool, warmth } from './clothes/cloth.ts';
export { hsl } from './clothes/colour.ts';
export { compare, type FitRow, fit } from './clothes/fit.ts';
export {
  dressy,
  info,
  isKept,
  isShoe,
  NOT_KEPT,
  SLOT_NAMES,
  SLOTS,
  slot,
  TYPES,
  UNKEPT,
} from './clothes/kinds.ts';
export { cap, hasShopPicture, kindOf, lookOf, shortName } from './clothes/names.ts';
export { asStyle, type Event, eventIn, OCC, OCCASIONS, styleIn } from './clothes/occasions.ts';
export { styleOf } from './clothes/wardrobe-style.ts';
export { asWritten, needsWording, WORDED, withWording } from './clothes/wording.ts';
export { care, dryClean } from './laundry/care.ts';
export { LOADS, type LoadKey, loadOf } from './laundry/loads.ts';
export { civil, dryHours, turnaround, washEnd, washOn } from './laundry/wash-time.ts';
export {
  type Avail,
  availability,
  dryText,
  dryWhen,
  isWorn,
  where,
  withoutOldStain,
} from './laundry/where.ts';
export { forYou, styling } from './outfits/advice.ts';
export { type Answer, answer } from './outfits/answer.ts';
export { outfits } from './outfits/choose.ts';
export { type Ctx } from './outfits/context.ts';
export { gaps, type Idea, offSeason, similar } from './outfits/gaps.ts';
export {
  exchange,
  look,
  makesWay,
  type Outfit,
  outfitName,
  outfitOf,
  pieces,
  resting,
  type Scored,
  upper,
  wearingOf,
} from './outfits/outfit.ts';
export { score } from './outfits/score.ts';
export { forOcc, stylesOf } from './outfits/style-match.ts';
export {
  countReady,
  type LookMatch,
  lookPieceName,
  type WornLook,
  wearLook,
} from './outfits/wear-look.ts';
export { basicText } from './planning/basics.ts';
export type { Packing, TripDay } from './planning/packing.ts';
export { type RunningOut, runningOut } from './planning/running-out.ts';
export { availFor, upcoming, usedBy } from './planning/timeline.ts';
export type { Fix } from './planning/trip-mend.ts';
export {
  isOnTrip,
  isTripOver,
  skyKey,
  skyOn,
  sweatOn,
  tripWashes,
  wearsAgain,
} from './planning/trip-rules.ts';
export { mend, pack } from './planning/trips.ts';
export { type Planned, tripAt } from './planning/uses.ts';
export { type WashTask, washTasks } from './planning/wash-tasks.ts';
export { ctxOf, weatherAt } from './planning/weather.ts';
export { convert } from './prices.ts';
export { DAY, dayName, HOUR, wday } from './time.ts';
