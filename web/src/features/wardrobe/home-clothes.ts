// Which clothes come first when somebody chooses what to wear at home.
import { slot } from '../../../../shared/logic.ts';
import type { GarmentType, Item } from '../../../../shared/types.ts';

/** The softest first. */
const SOFT: GarmentType[] = [
  'sweats',
  'sleepwear',
  'tee',
  'hoodie',
  'leggings',
  'shorts',
  'cardigan',
  'knit',
];

const isHere = (item: Item) => item.status !== 'away' && item.status !== 'packed';

function rankCosiness(item: Item) {
  if (item.home) {
    return 0;
  }
  return SOFT.includes(item.type) && !item.sport ? 1 + SOFT.indexOf(item.type) : 50;
}

/** What could take the place of `current`, or without it go on top of the rest. `homeIds`: what is worn at home already. */
export function listHomeChoices(items: Item[], homeIds: string[], current?: Item): Item[] {
  const isChoice = (item: Item) => {
    if (item.id === current?.id) {
      return true;
    }
    const isRightKind = current ? slot(item) === slot(current) : slot(item) !== 'extra';
    return isRightKind && !homeIds.includes(item.id);
  };
  const isCurrent = (item: Item) => +(item.id === current?.id);
  const isSameType = (item: Item) => +(item.type === current?.type);
  return items
    .filter(item => isChoice(item) && isHere(item))
    .sort(
      (one, other) =>
        isCurrent(other) - isCurrent(one) ||
        isSameType(other) - isSameType(one) ||
        rankCosiness(one) - rankCosiness(other),
    );
}

/** Everything for at home: what is worn there now, what was bought for it, then the soft things. */
export function listHomeClothes(items: Item[], homeIds: string[]): Item[] {
  const rank = (item: Item) => {
    if (homeIds.includes(item.id)) {
      return 0;
    }
    if (item.home) {
      return 1;
    }
    return SOFT.includes(item.type) ? 2 + SOFT.indexOf(item.type) : 99;
  };
  return items
    .filter(item => slot(item) !== 'extra' && isHere(item))
    .sort((one, other) => rank(one) - rank(other));
}
