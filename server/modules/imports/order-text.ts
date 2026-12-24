// Products in the plain text of an order or a receipt.
import { notClothes, typeOf } from '../wardrobe/garment-words.ts';
import { readLines } from './order-line.ts';
import type { Line } from './order-types.ts';
import { ALSO, LABEL, TOTAL } from './order-words.ts';

const MOST_LINES_OF_ONE = 10;

/** Long runs of blank space say nothing and make the patterns here very slow. */
export const calm = (text: string) =>
  text
    .replace(/[^\S\n]{2,}/g, blanks => (blanks.includes('\t') ? '\t' : '  '))
    .replace(/(?:\n[^\S\n]?){4,}/g, '\n\n\n');

/** Whether the lines around a product said enough to believe that it is one. */
export const isEnough = (line: Line | null): line is Line =>
  !!line && !!line.name && (line.price !== undefined || !!line.size || !!line.code);

/** Products in plain text: a name, then its details until the next name. */
export function fromText(text: string): Line[] {
  const all = calm(text)
    .split('\n')
    .map(line => line.trim());
  const advertsAt = all.findIndex(line => ALSO.test(line));
  const lines = (advertsAt > 3 ? all.slice(0, advertsAt) : all).filter(
    line => !/^[-_=*.\s]{3,}$/.test(line),
  );
  const starts = [...lines.keys()].filter(i => startsProduct(lines[i]));
  return starts
    .map((start, i) => {
      const next = starts[i + 1] ?? lines.length;
      return readLines(lines.slice(start, Math.min(next, start + MOST_LINES_OF_ONE)));
    })
    .filter(isEnough)
    .filter(line => line.price !== undefined || line.code || (line.size && line.colour));
}

/** Things that are not clothes start one too, so that their details do not go to the garment before them. */
function startsProduct(line: string) {
  if (!line || TOTAL.test(line)) {
    return false;
  }
  const name = line.replace(/^\d{1,2}\s*[x×]\s*/i, '');
  const isGarment =
    typeOf(name) &&
    !LABEL.test(line) &&
    !/[.!?:]$/.test(line) &&
    line.length < 100 &&
    name.split(' ').length < 13;
  return isGarment || (notClothes(line) && line.length < 60);
}
