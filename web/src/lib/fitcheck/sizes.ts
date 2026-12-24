// Reading and comparing the names of sizes: S, W32/34, EU 42.
const LETTER_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
/** The most sizes that are compared side by side. */
const MAX_SIZES = 5;

/** A size and its two neighbours, to compare side by side. */
export function listNeighbours(size: string | undefined): string[] {
  const name = (size ?? '').trim().toUpperCase();
  const at = LETTER_SIZES.indexOf(name === '2XL' ? 'XXL' : name);
  if (at >= 0) {
    return LETTER_SIZES.slice(Math.max(0, at - 1), at + 2);
  }
  const numbered = /^(W|EU|UK|US)?\s?(\d{1,2})(?:\s?[/X]\s?L?(\d{2}))?$/.exec(name);
  if (!numbered) {
    return name ? [size!.trim()] : [];
  }
  const [, system, digits, length] = numbered;
  const value = +digits;
  const step = findStep(system, value);
  return [value - step, value, value + step]
    .filter(number => number > 0)
    .map(number => `${system ? `${system} ` : ''}${number}${length ? `/${length}` : ''}`);
}

/** Trousers go up by one inch, most other numbered sizes by two. */
function findStep(system: string | undefined, value: number): number {
  const isEven = value >= 40 || system === 'EU' || (system === 'UK' && value < 24) || value < 20;
  return isEven ? 2 : 1;
}

/** Without the system and spaces, so that "EU 42" and "42" are alike. */
const toBareSize = (size: string) =>
  size
    .toUpperCase()
    .replace(/^(?:W|EU|UK|US)\s?(?=\d)/, '')
    .replace(/^2XL$/, 'XXL')
    .replace(/\s/g, '');

/** "32" is the same as "32/34", but "32/32" is not. */
function isSameSize(first: string, second: string): boolean {
  const hasBothLengths = first.includes('/') && second.includes('/');
  return first === second || (!hasBothLengths && first.split('/')[0] === second.split('/')[0]);
}

/** The sizes of one product worth a look: the usual one and its neighbours if the shop has them, else a few from the middle of what it has. */
export function pickSizes(size: string | undefined, shopSizes: string[]): string[] {
  const near = listNeighbours(size);
  if (!shopSizes.length) {
    return near;
  }
  const inShop = shopSizes.filter(shopSize =>
    near.some(name => isSameSize(toBareSize(name), toBareSize(shopSize))),
  );
  if (inShop.length) {
    return inShop.slice(0, MAX_SIZES);
  }
  const from = Math.max(0, Math.floor((shopSizes.length - MAX_SIZES) / 2));
  return shopSizes.slice(from, from + MAX_SIZES);
}

/** The sizes somebody typed, whatever they put between them. */
export function parseSizes(text: string): string[] {
  const names = text
    .split(/[,;\n]+|\s{2,}|\s+(?:and|or)\s+/i)
    .flatMap(part => splitAtSpaces(part.trim()))
    .filter(Boolean)
    .map(name => (name.length < 5 ? name.toUpperCase() : name));
  return [...new Set(names)].slice(0, MAX_SIZES);
}

/** "S M L" is three sizes, but "EU 42" and "one size" are one. */
function splitAtSpaces(text: string): string[] {
  const isShortWords = /^[a-z\d]{1,4}(\s+[a-z\d]{1,4})+$/i.test(text);
  const isOneName = /^(eu|uk|us|w)\s|^one size$/i.test(text);
  return isShortWords && !isOneName ? text.split(/\s+/) : [text];
}
