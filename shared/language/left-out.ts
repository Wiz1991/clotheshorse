// Which clothes stay at home: "no jeans", "without the black boots".
import { info } from '../clothes/kinds.ts';
import type { GarmentType, Item } from '../types.ts';

const KINDS: [RegExp, GarmentType[]][] = [
  [/^boots?$/, ['boot']],
  [/^(trainers|sneakers)$/, ['sneaker']],
  [/^heels$/, ['heel']],
  [/^sandals$/, ['sandal']],
  [/^(loafers|smart shoes)$/, ['loafer']],
  [/^jeans$/, ['jeans']],
  [/^chinos$/, ['chinos']],
  [/^shorts$/, ['shorts']],
  [/^skirts?$/, ['skirt']],
  [/^leggings$/, ['leggings']],
  [/^(sweatpants|joggers)$/, ['sweats']],
  [/^dress(es)?$/, ['dress']],
  [/^(coats?)$/, ['coat']],
  [/^(jackets?)$/, ['jacket', 'shell']],
  [/^rain ?jackets?$/, ['shell']],
  [/^(blazers?)$/, ['blazer']],
  [/^suits?$/, ['blazer']],
  [/^(jumpers?|sweaters?|pullovers?)$/, ['knit']],
  [/^cardigans?$/, ['cardigan']],
  [/^hoodies?$/, ['hoodie']],
  [/^(knitwear|wool)$/, ['knit', 'cardigan']],
  [/^shirts?$/, ['shirt']],
  [/^(t-?shirts?|tees?)$/, ['tee']],
  [/^polos?$/, ['polo']],
  [/^roll ?necks?$/, ['roll']],
  [/^(hats?|beanies?|caps?)$/, ['beanie', 'cap']],
  [/^scar(f|ves)$/, ['scarf']],
  [/^gloves$/, ['gloves']],
];
/** Which kinds or pieces "the black jeans" are, as TripHow.not keeps them. Nothing, when nobody could tell. */
export function meant(words: string, items: Item[]): string[] {
  const text = words.toLowerCase().trim();
  const kind = KINDS.find(([known]) => known.test(text));
  if (kind) {
    return kind[1];
  }
  const wanted = text
    .split(/\s+/)
    .filter(word => word.length > 1)
    .map(word => word.replace(/s$/, ''));
  if (!wanted.length) {
    return [];
  }
  const isMeant = (item: Item) => {
    const known = `${item.name} ${item.colour} ${item.brand} ${info(item).label}`.toLowerCase();
    return wanted.every(word => known.includes(word));
  };
  return items.filter(isMeant).map(item => item.id);
}
