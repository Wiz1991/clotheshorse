// The colours and pictures that a product lists in the data of a shop's own app.
import { tidyColour } from './names.ts';
import { fieldLike, listOf, type PageNode, picturesIn, textOf } from './page-values.ts';

interface ListedColour {
  name: string;
  codes: string[];
  image?: string;
}

/** The colours it is sold in, each with its own picture when the page lists them by colour code. */
export const coloursOf = (product: PageNode, url: string): ListedColour[] =>
  listOf<any>(product[fieldLike(product, /^colou?rs$/i) ?? '']).flatMap(colour => {
    const name = textOf(colour?.name ?? colour?.displayName ?? colour?.label);
    if (!name) {
      return [];
    }
    const codes = [colour?.displayCode, colour?.code, colour?.id].filter(Boolean).map(String);
    const image =
      pictureOfColour(product.images, codes, url) ??
      picturesIn(colour.image ?? colour.mainImage, url)[0];
    return [{ name: tidyColour(name), codes, image }];
  });

function pictureOfColour(images: any, codes: string[], url: string, depth = 0): string | undefined {
  if (!images || typeof images !== 'object' || depth > 2 || Array.isArray(images)) {
    return;
  }
  for (const code of codes) {
    const picture = images[code];
    if (picture) {
      const address =
        typeof picture === 'string' ? picture : (picture.image ?? picture.url ?? picture.src);
      const [found] = picturesIn(address, url);
      if (found && !/chip|swatch/i.test(found)) {
        return found;
      }
    }
  }
  for (const inner of Object.values(images)) {
    const found = pictureOfColour(inner, codes, url, depth + 1);
    if (found) {
      return found;
    }
  }
}

/** The colour that the address names, or the only one there is. */
export function colourOfAddress(colours: ListedColour[], url: string) {
  const asked = [...new URL(url).searchParams]
    .filter(([field]) => /colou?r/i.test(field))
    .map(([, value]) => value);
  const isAsked = (code: string) =>
    asked.includes(code) || asked.includes(code.replace(/^COL/, ''));
  return (
    colours.find(({ codes }) => codes.some(isAsked)) ??
    (colours.length === 1 ? colours[0] : undefined)
  );
}

export function picturesOf(product: PageNode, url: string) {
  const field = fieldLike(product, /^(?:images?|media|gallery|pictures)$/i);
  if (!field) {
    return [];
  }
  const addresses = listOf(product[field]).map((image: any) =>
    typeof image === 'string'
      ? image
      : (image?.url ?? image?.src ?? image?.baseUrl ?? image?.image),
  );
  return picturesIn(addresses, url);
}
