// Sizes as shops write them.

const LETTER = '(?:XXS|XS|S/M|M/L|L/XL|XS/S|S|M|L|XL|XXL|XXXL|[2-5]XL)';
const WHOLE_SIZE = new RegExp(
  `^(?:${LETTER}(?:\\s*\\([^)]{1,20}\\))?|(?:EU|UK|US|EUR|IT|FR|DE)?\\s?\\d{1,3}(?:[.,]5|\\s?1/2)?(?:\\s?(?:R|S|L|Regular|Short|Long|EU|UK|US))?|W?\\s?\\d{2}W?\\s?[/xX\\s]\\s?L?\\s?\\d{2}L?|W\\d{2}|\\d{2} ?in|One ?size|O/?S|Einheitsgröße|Taille unique|Talla única|TU|(?:Rozmiar )?uniwersalny)$`,
  'i',
);
const LETTER_FOR_WORDS: Record<string, string> = {
  'extra small': 'XS',
  'x-small': 'XS',
  small: 'S',
  medium: 'M',
  large: 'L',
  'extra large': 'XL',
  'x-large': 'XL',
  'xx-large': 'XXL',
};
const LABELLED_SIZE = new RegExp(
  `(?:\\bsize|größe|\\bgr\\.|\\btaille|\\btalla|\\btaglia|\\bmaat|\\bstorlek|\\brozmiar|\\brozm\\.)\\s*[:\\-]?\\s*((?:(?:EU|UK|US|EUR|IT|FR|DE)\\s?)?(?:${LETTER}\\b|W?\\s?\\d{2}\\s?[/xX]\\s?L?\\s?\\d{2}|W\\s?\\d{2}(?:\\s?L\\s?\\d{2})?|\\d{1,3}(?:[.,]5)?|One size|Einheitsgröße|Taille unique|Talla única|uniwersalny))`,
  'i',
);
const ONE_SIZE =
  /^(?:one ?size|o\/?s|einheitsgröße|taille unique|talla única|tu|(?:rozmiar )?uniwersalny)$/i;

export const isSize = (text: string) =>
  WHOLE_SIZE.test(text.trim()) || text.trim().toLowerCase() in LETTER_FOR_WORDS;

/** A size after its label ("Size: M", "Größe 38", "Taille : 40"), or none. */
export const sizeIn = (text: string) => {
  const match = LABELLED_SIZE.exec(text);
  return match ? tidySize(match[1]) : null;
};

export const tidySize = (text: string) => {
  const size = text.replace(/\s+/g, ' ').trim();
  const letter = LETTER_FOR_WORDS[size.toLowerCase()];
  if (letter !== undefined) {
    return letter;
  }
  if (ONE_SIZE.test(size)) {
    return 'One size';
  }
  if (isWaistAndLength(size)) {
    return size.replace(/^w?\s?(\d{2})\D+(\d{2})l?$/i, '$1/$2');
  }
  return new RegExp(`^${LETTER}$`, 'i').test(size) ? size.toUpperCase() : size;
};

/** "W32 L34", "32/34", "32x34L". */
const isWaistAndLength = (size: string) =>
  /^w?\s?(\d{2})\s?[/x\s]?\s?l\s?(\d{2})$/i.test(size) ||
  /^w?\s?(\d{2})w?\s?[/x]\s?(\d{2})l?$/i.test(size);
