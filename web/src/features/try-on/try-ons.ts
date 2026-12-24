// Try-ons and the clothes in them.
import { answer, ctxOf, type Outfit, outfitName, pieces, slot } from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';

export const toOutfit = (items: Item[]): Outfit =>
  Object.fromEntries(items.map(item => [slot(item), item]));

export const nameClothes = (items: Item[]) =>
  items.length === 1 ? items[0].name : outfitName(toOutfit(items));

/** Without the ones that were deleted. */
export const findItems = (state: State, ids: string[]) =>
  ids.flatMap(id => state.items.find(item => item.id === id) ?? []);

/** Without the ones of things from a shop, which stand with that thing. The newest first. */
export const listOwnTryOns = (state: State) =>
  state.tryons.filter(tryOn => !tryOn.deal).sort((one, other) => other.created - one.created);

/** A drawing is not enough to try something on. */
export const hasPhoto = ({ photos }: Item) =>
  !!(photos?.cut || photos?.shop || photos?.flat || photos?.front);

/** What is worn, or what would be for today. */
export function listClothesOfToday(state: State): string[] {
  if (state.wearing) {
    return state.wearing.ids;
  }
  const best = answer(state.items, ctxOf(state, 'casual')).ready[0];
  return best ? pieces(best.o).map(item => item.id) : [];
}
