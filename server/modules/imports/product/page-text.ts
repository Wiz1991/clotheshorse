// The words of a page, and the fabric and the care that they state.
import { load } from 'cheerio';
import type { Fibre } from '../../../../shared/types.ts';
import { careIn, fibresIn } from '../../wardrobe/garment-words.ts';

const NOT_TEXT = 'script,style,noscript,svg,template,nav,header,footer,iframe';
const CLOSED = '[hidden],[aria-hidden="true"]';
const BLOCKS = 'p,div,li,tr,dt,dd,h1,h2,h3,h4,h5,h6,section,article,button,label,option';

/** The page as a person reads it: one line per block, without menus and scripts. `withClosed`: also what only shows after a click. */
export function pageText(html: string, longest = 60_000, withClosed = false): string {
  const $ = load(html);
  $(withClosed ? NOT_TEXT : `${NOT_TEXT},${CLOSED}`).remove();
  $('br').replaceWith('\n');
  $('td,th').append(' \t');
  $(BLOCKS).append('\n').prepend('\n');
  return $('body')
    .text()
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ ?\n ?(?:\s*\n)*/g, '\n')
    .trim()
    .slice(0, longest);
}

const NOT_THE_FABRIC =
  /lining|futter|doublure|forro|fodera|pocket|trim|filling|padding|rib\b|sole|podszew|wype[łl]nieni|kiesze|[śs]ci[ąa]gacz|wyko[ńn]czeni|lam[óo]wk|podeszw|wy[śs]ci[óo][łl]k/i;

/** Fibre content anywhere in a longer text. Linings and trims only count when nothing else is given. */
export function fibresInText(text: string): Fibre[] {
  let spare: Fibre[] = [];
  for (const { index } of text.matchAll(/\d{1,3}(?:[.,]\d)?\s?%/g)) {
    const before = text.slice(Math.max(0, index - 45), index);
    const lead = before.trimEnd().split(/[\n;]/).at(-1)!.slice(-30) + ' ';
    const after = text.slice(index, index + 200);
    const inLine = fibresIn(lead + after.split('\n')[0]);
    const fibres = inLine.length ? inLine : fibresIn(lead + after);
    if (!fibres.length) {
      continue;
    }
    if (!NOT_THE_FABRIC.test(before)) {
      return fibres;
    }
    if (!spare.length) {
      spare = fibres;
    }
  }
  return spare;
}

/** Washing instructions anywhere in a longer text. */
export function careInText(text: string) {
  for (const { index } of text.matchAll(
    /wash|dry clean|wäsche|waschen|reinigung|lavage|lavar|lavare|lavable|(?<!\p{L})pra(?:ć|c|nie)(?!\p{L})|czyszczenie chemiczne/giu,
  )) {
    const care = careIn(text.slice(Math.max(0, index - 120), index + 400));
    if (care) {
      return care;
    }
  }
}
