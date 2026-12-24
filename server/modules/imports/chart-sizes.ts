// Sizes as size charts write them: "M", "EU 40", "Large", "32/34".

const NAMED_SIZES: Record<string, string> = {
  'EXTRA SMALL': 'XS',
  SMALL: 'S',
  MEDIUM: 'M',
  LARGE: 'L',
  'EXTRA LARGE': 'XL',
  'X-SMALL': 'XS',
  'X-LARGE': 'XL',
  '2XL': 'XXL',
  '3XL': 'XXXL',
};
const shortSize = (size: string) => NAMED_SIZES[size] ?? size;

const bareSize = (text: string) =>
  text
    .toUpperCase()
    .replace(/\b(?:SIZE|EU|EUR|UK|US|W|TAILLE|GRÖSSE|GRÖßE|GR)\b\.?:?/g, ' ')
    .replace(/^W(?=\d)/, '')
    .replace(/\s+/g, ' ')
    .trim();

/** How well a cell of a chart names a size: 3 exactly, 2 among others, 1 only the first part of it, 0 not. */
export function sizeMatch(cell: string, size: string) {
  const inCell = bareSize(cell);
  const wanted = bareSize(size);
  if (!inCell || !wanted) {
    return 0;
  }
  if (shortSize(inCell) === shortSize(wanted)) {
    return 3;
  }
  const parts = inCell.split(/[\s/(),|]+/).map(shortSize);
  if (parts.includes(shortSize(wanted))) {
    return 2;
  }
  const firstPart = shortSize(wanted.split(/[/\s(]/)[0]);
  return parts.length <= 3 && parts.includes(firstPart) ? 1 : 0;
}

export const looksLikeSize = (text: string) =>
  /^(?:size\s*)?(?:(?:EU|UK|US|EUR|W)?\s?\d{2,3}(?:\s?[/x]\s?(?:L\s?)?\d{2})?|\d?X{0,3}[SML]|[2-5]XL|XX?S|S\/M|M\/L|L\/XL|small|medium|large|x-?(?:small|large)|one size)(?:\s*\([^)]*\))?$/i.test(
    text.trim(),
  );
