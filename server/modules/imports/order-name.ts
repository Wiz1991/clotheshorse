// Which text is the name of a product, and what shops put behind it.
import { TYPES } from '../../../shared/logic.ts';
import { hexOf, isSize, tidySize, typeOf } from '../wardrobe/garment-words.ts';
import type { Line } from './order-types.ts';
import { CODE } from './order-words.ts';
import { tidyColour } from './product/names.ts';

/** The first one that names a kind of garment, else (not when `strict`) the first that is short enough to be a name. */
export function chooseName(names: string[], strict: boolean) {
  const wordCount = (name: string) => name.split(' ').length;
  const garment = names.find(name => typeOf(name) && !/[.!?]$/.test(name) && wordCount(name) < 14);
  if (garment || strict) {
    return garment;
  }
  return names.find(name => !/[.!?:]$/.test(name) && wordCount(name) < 9);
}

/** Shops put size, colour and code behind the name. They go to their own place, where nothing is known yet. */
export function takeDetailsOutOfName(line: Line) {
  const beforeSize = /^(.*?)[\s,–-]+(?:size|größe|taille)\s*:?\s*\S+(?:\s\S+)?$/i.exec(
    line.name,
  )?.[1];
  if (beforeSize && typeOf(beforeSize)) {
    line.name = beforeSize;
  }

  const [, beforeCode, code] = /^(.*\S)\s+(\S+)$/.exec(line.name) ?? [];
  if (code && CODE.test(code) && typeOf(beforeCode)) {
    line.code ??= code;
    line.name = beforeCode;
  }

  takeListOffName(line);

  // tills print the size after the name without a label: "Slim fit jeans 32/32"
  const [, beforeLast, last] = /^(.*\S)[\s,–-]+(\S+)$/.exec(line.name) ?? [];
  const type = beforeLast && typeOf(beforeLast);
  if (type && isSizeAfterName(last, TYPES[type].slot === 'shoes')) {
    line.size ??= tidySize(last);
    line.name = beforeLast;
  }
}

/** "501 Original Fit Jeans, Dark Stonewash, 32W / 32L" */
function takeListOffName(line: Line) {
  const parts = line.name.split(/\s*,\s*/);
  if (parts.length < 2 || !typeOf(parts[0])) {
    return;
  }
  while (parts.length > 1) {
    const last = parts.at(-1)!;
    if (isSize(last)) {
      line.size ??= tidySize(last);
    } else if (hexOf(last) && !typeOf(last)) {
      line.colour ??= tidyColour(last);
    } else {
      break;
    }
    parts.pop();
  }
  line.name = parts.join(', ');
}

/** For shoes a bare number may be the model. */
const isSizeAfterName = (word: string, isShoes: boolean) =>
  /^(?:[2-5]?X{0,3}[SL]|M|S\/M|M\/L|L\/XL|W?\d{2}\s?[/xX]\s?L?\d{2}|\d{2}(?:R|L|S|in))$/.test(
    word,
  ) ||
  (!isShoes && /^(?:2[6-9]|[3-5]\d|6[0-2])$/.test(word));
