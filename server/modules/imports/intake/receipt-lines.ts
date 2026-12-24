import { moneyIn } from '../../wardrobe/garment-words.ts';
import { clean, fromText, type Line } from '../orders.ts';

/** A price without a currency at the end of a line, perhaps with a tax letter behind it. */
const BARE_PRICE = /(?<![\d.,/])(\d{1,4}[.,]\d{2})\s*[A-Z*]{0,2}\s*$/;

/** What was bought, from the text of a receipt. Tills print prices without a currency sign, at the end of the line. */
export function receiptLines(text: string, usualCurrency: string, shop = ''): Line[] {
  const currency = moneyIn(text)[0]?.currency ?? usualCurrency;
  const withCurrencies = text
    .replace(/[^\S\n]{4,}/g, blanks => (blanks.includes('\t') ? '\t' : '   '))
    .split('\n')
    .map(line => (moneyIn(line).length ? line : line.replace(BARE_PRICE, `$1 ${currency}`)))
    .join('\n');
  return clean(fromText(withCurrencies), shop);
}
