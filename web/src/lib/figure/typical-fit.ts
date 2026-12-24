import { slot } from '../../../../shared/logic.ts';
import type { GarmentFit, GarmentType, Item } from '../../../../shared/types.ts';
import type { FullBody } from './body.ts';

export type FullFit = Required<GarmentFit>;

/** The height that the lengths below were taken for. */
const REFERENCE_HEIGHT = 178;
const LENGTHS: Partial<Record<GarmentType, number>> = {
  tee: 70,
  polo: 70,
  shirt: 75,
  roll: 67,
  knit: 66,
  cardigan: 67,
  hoodie: 69,
  overshirt: 74,
  blazer: 73,
  gilet: 67,
  coat: 104,
  jacket: 65,
  shell: 74,
  dress: 102,
  jumpsuit: 64,
  skirt: 62,
};
/** How much wider than the chest it is made, all the way round. */
const CHEST_EASE: Partial<Record<GarmentType, number>> = {
  tee: 10,
  polo: 10,
  shirt: 13,
  roll: 4,
  knit: 11,
  cardigan: 12,
  hoodie: 20,
  overshirt: 18,
  blazer: 12,
  gilet: 16,
  coat: 21,
  jacket: 20,
  shell: 22,
  dress: 7,
  jumpsuit: 11,
};
const WIDE_SHOULDERED: GarmentType[] = ['hoodie', 'tee', 'coat', 'overshirt'];

/** A garment of this type that would fit this body: stands in for anything not measured. */
export function guessFit(item: Pick<Item, 'type' | 'art'>, body: FullBody): FullFit {
  const { type } = item;
  const cut = item.art?.cut;
  const scale = body.height / REFERENCE_HEIGHT;
  return {
    chest: (body.chest + (CHEST_EASE[type] ?? 12)) / 2,
    shoulder: body.shoulder + (WIDE_SHOULDERED.includes(type) ? 2.5 : 0.5),
    length: (LENGTHS[type] ?? 68) * scale,
    sleeve: guessSleeve(item, body, scale),
    waist: body.waist + guessWaistEase(type),
    hip: body.hip + guessHipEase(type, cut),
    rise: guessRise(type, cut) * scale,
    inseam: type === 'shorts' ? 18 * scale : body.inseam + (type === 'sweats' ? -3 : 0),
    hem: guessHem(type, cut),
  };
}
type Cut = NonNullable<Item['art']>['cut'];

function guessSleeve(item: Pick<Item, 'type'>, body: FullBody, scale: number): number {
  switch (item.type) {
    case 'gilet':
    case 'dress':
      return 0;
    case 'tee':
    case 'polo':
      return 21 * scale;
    default:
      return body.arm + (slot(item) === 'outer' ? 1.5 : 0.5);
  }
}

function guessWaistEase(type: GarmentType): number {
  if (type === 'dress') {
    return 9;
  }
  return type === 'jumpsuit' ? 12 : 1;
}

function guessHipEase(type: GarmentType, cut: Cut): number {
  if (type === 'leggings') {
    return -2;
  }
  if (type === 'dress') {
    return 8;
  }
  if (cut === 'wide') {
    return 11;
  }
  return cut === 'slim' ? 3 : 6;
}

function guessRise(type: GarmentType, cut: Cut): number {
  if (type === 'jumpsuit') {
    return 32;
  }
  return cut === 'wide' ? 31 : 28;
}

const HEMS: Partial<Record<GarmentType, number>> = { skirt: 50, dress: 56, shorts: 29 };

function guessHem(type: GarmentType, cut: Cut): number {
  const ownHem = HEMS[type];
  if (ownHem) {
    return ownHem;
  }
  if (cut === 'wide') {
    return 26;
  }
  if (cut === 'slim' || type === 'sweats') {
    return 15.5;
  }
  return type === 'leggings' ? 11 : 19;
}
