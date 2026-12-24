// A shim: this moved to features/wardrobe, with words for names. New code imports it from there.
export {
  describeLook as lookState,
  describeWear as wornText,
  findNotReady as notReady,
  findStyle as styleOf,
  isSameLook as sameLook,
  type Look,
  suggestName as lookName,
} from '../features/wardrobe/looks.ts';
