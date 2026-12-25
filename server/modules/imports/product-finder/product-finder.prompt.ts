// The question for the model that searches the web for a garment somebody owns.
import type { Settings } from '../../../../shared/types.ts';
import { quoted } from '../../../ai/language.ts';
import { type Code, codeOf } from '../product-code.ts';
import type { LabelClues } from './product-finder.agent.ts';

const PAGES = `Find the shop page of a garment someone owns. Return pages about one product each: the brand's own shop first, then well-known shops, then archived or resale listings when it is no longer sold. Leave out search pages, category pages, reviews and blogs. url and image: full addresses you saw in the results, never made up. composition: the words about fibres on that page, copied. code: a style or barcode number printed on that page. why: at most ten words on what matches, such as "Same product code". Return an empty list rather than something that only looks similar`;

export const findPrompt = (code: Code | null) =>
  `${PAGES}${code ? ': the product code must match' : ''}.`;
export const labelPrompt = `${PAGES}. Search for the brand with the product name, and for each number separately. Without a brand, find out from the company and the shape of the number whose it is. When each colour has a page of its own, give the page of the colour on the label.`;

/** "They live in PL and usually buy from the men's department." */
const whereTheyBuy = ({ country, dept }: Settings) =>
  `They live in ${country}${dept === 'any' ? '' : ` and usually buy from the ${dept}'s department`}.`;

export function findQuestion(text: string, code: Code | null, settings: Settings) {
  if (!code) {
    return `What the person typed: ${quoted('words', text.slice(0, 300))}\n${whereTheyBuy(settings)}`;
  }
  const kind = code.kind === 'ean' ? ' It is an EAN barcode number.' : '';
  const looksLike = code.shop ? ` It looks like a ${code.shop} code.` : kind;
  const typedMore = text.trim().length > code.code.length + 3;
  const typed = typedMore ? ` They typed: ${quoted('words', text.slice(0, 200))}` : '';
  return `Product code from the tag: ${quoted('code', code.code)}${looksLike}${typed}\n${whereTheyBuy(settings)}`;
}

const CLUE_WORDS: Record<keyof LabelClues, string> = {
  brand: 'Brand',
  site: 'Website of the brand',
  product: 'Product name',
  style: 'Style number',
  numbers: 'Other numbers, one of which may be the style number',
  ean: 'Barcode number (EAN)',
  colour: 'Colour',
  size: 'Size',
  maker: 'Company on the label, perhaps only the owner or importer of the brand',
};
/** Some shops number their clothes in a way of their own, which tells whose it is when no brand is printed. */
function looksLike({ style, brand }: LabelClues, country: string) {
  const code = !brand && style ? codeOf(style, country) : null;
  const sisters = code?.domains?.length ? `, or of ${code.domains.join(', ')}` : '';
  return code?.shop ? ` The style number has the shape of one of ${code.shop}${sisters}.` : '';
}

export function labelQuestion(clues: LabelClues, settings: Settings) {
  const lines = (Object.keys(CLUE_WORDS) as (keyof LabelClues)[])
    .filter(clue => clues[clue])
    .map(clue => `${CLUE_WORDS[clue]}: ${[clues[clue]].flat().join(', ')}`);
  return `What the label in the garment says: ${quoted('label', lines.join('\n'))}${looksLike(clues, settings.country)}\n${whereTheyBuy(settings)}`;
}
