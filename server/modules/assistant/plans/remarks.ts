import { cap, type Packing, shortName } from '../../../../shared/logic.ts';
import { list, short, wd } from '../turn.ts';

/** The facts about a trip that nobody sees at once: what is not fresh, what has to be washed first, what is missing. */
export function remarks(packing: Packing): string[] {
  return [notFresh(packing), toWash(packing), daysWithoutOutfit(packing)].filter(Boolean);
}

function notFresh({ stale }: Packing): string {
  const names = [...new Set(stale.map(({ item }) => item))].map(shortName);
  if (!names.length) {
    return '';
  }
  const verb = names.length > 1 || names[0].endsWith('s') ? 'are' : 'is';
  return `${cap(list(names))} ${verb} worn again unwashed, nothing else is left.`;
}
function toWash({ wash, by }: Packing): string {
  const names = wash.slice(0, 4).map(({ i: item }) => shortName(item));
  return names.length ? `To wash first: ${list(names)}, by ${short(by!)}.` : '';
}
function daysWithoutOutfit({ days }: Packing): string {
  const without = days.filter(day => !day.outfit);
  if (!without.length) {
    return '';
  }
  return without.length === days.length
    ? 'Nothing suitable in the wardrobe.'
    : `Nothing suitable for ${list(without.map(day => wd(day.at)))}.`;
}
