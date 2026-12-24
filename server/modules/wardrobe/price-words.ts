// Prices in a text, with their currency.

const CURRENCIES: [RegExp, string][] = [
  [/£|\bgbp\b/i, 'GBP'],
  [/€|\beur\b|euro/i, 'EUR'],
  [/\bcad\b|ca\$|c\$/i, 'CAD'],
  [/\baud\b|au\$|a\$/i, 'AUD'],
  [/us\$|\$|\busd\b/i, 'USD'],
  [/\bchf\b|\bfr\.\s*\d/i, 'CHF'],
  [/\bsek\b/i, 'SEK'],
  [/\bdkk\b/i, 'DKK'],
  [/\bnok\b/i, 'NOK'],
  [/\bkr\b/i, 'SEK'],
  [/zł|\bpln\b/i, 'PLN'],
  [/¥|\bjpy\b|円/i, 'JPY'],
  [/\btry\b|₺/i, 'TRY'],
  [/\bczk\b|kč/i, 'CZK'],
];

/** The number in "1.299,00 €" or "£1,299": the last point or comma with one or two digits behind it is the decimal one. */
export const amount = (text: string) => {
  const digits = text.replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');
  const decimals = /[.,](\d{1,2})$/.exec(digits);
  const whole = (decimals ? digits.slice(0, decimals.index) : digits).replace(/[.,]/g, '');
  const fraction = decimals ? +decimals[1] / 10 ** decimals[1].length : 0;
  const value = +(whole || '0') + fraction;
  return Number.isFinite(value) ? value : NaN;
};

export const MONEY =
  /(?:(?:£|€|(?:US|CA|AU|C|A)?\$|¥|₺|\b(?:GBP|EUR|USD|CAD|AUD|CHF|SEK|DKK|NOK|PLN|JPY)\b)\s?\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d{1,2})?|(?<![\d/][.,]?)(?:\d{1,3}(?:(?:[.\s]\d{3})+|(?:,\d{3})+)(?!\d)|\d{1,6})(?:[.,]\d{1,2})?\s?(?:(?:£|€|\$|¥|₺)(?!\s?\d)|zł|kr\b|Kč|\b(?:GBP|EUR|USD|CAD|AUD|CHF|SEK|DKK|NOK|PLN|JPY)\b))/gi;

/** Every price in a text, in the order written. */
export const moneyIn = (text: string) =>
  [...text.replace(/\u00a0/g, ' ').matchAll(MONEY)]
    .map(match => ({
      price: amount(match[0]),
      currency: CURRENCIES.find(([words]) => words.test(match[0]))?.[1],
      at: match.index,
      text: match[0],
    }))
    .filter(({ price }) => price > 0 && price < 1e5);
