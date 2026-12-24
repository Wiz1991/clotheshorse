// A shim: this moved to features/try-on, with words for names. New code imports it from there.
export { TriedOn } from '../features/try-on/TriedOn.tsx';
export {
  findItems as byIds,
  listOwnTryOns as ownTryOns,
  nameClothes as nameOf,
  toOutfit as asOutfit,
} from '../features/try-on/try-ons.ts';
