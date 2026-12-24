// Which picture addresses on a shop page belong to one product, and to one colour of it.

const MOST = 16;
const PICTURE_FILE = /\.(?:jpe?g|png|webp|avif)(?:$|[?&/])/i;
const NOT_A_PRODUCT_PICTURE =
  /chip|swatch|\bnavi|navi_|thumb|sprite|icon|logo|video|poster|size[-_]?(?:chart|guide)|measure/i;

const parseUrl = (address: string) => (URL.canParse(address) ? new URL(address) : null);

/** What only this product's pictures have in their address: its number, or the folder they lie in. */
const marksIn = (address: string) =>
  parseUrl(address)
    ?.pathname.split('/')
    .flatMap(part => part.match(/\d{5,}|[0-9a-f]{8}-[0-9a-f-]{20,}|[0-9a-f]{16,}/gi) ?? []) ?? [];

/** One picture in several sizes has one of these. Throws when the path is badly encoded. */
const pictureKey = ({ hostname, pathname }: URL) =>
  hostname +
  decodeURIComponent(pathname)
    .replace(/([_-])(?:\d{2,4}x\d{0,4}|\d{2,4}w|small|medium|large|xl|zoom)(?=[_.-]|$)/gi, '')
    .replace(/\/(?:w|h|t)_?\/?\d{2,4}(?=\/)/gi, '')
    .toLowerCase();
function pictureKeyOf(address: string) {
  try {
    return pictureKey(new URL(address));
  } catch {
    return null;
  }
}

/** Other pictures on the page that belong to the same product, in the order of the page. `named`: pictures whose description is the product's name. */
export function siblings(
  html: string,
  images: string[],
  named: string[] = [],
  code?: string,
): string[] {
  const known = new Set(images.map(pictureKeyOf).filter(key => key !== null));
  const found: string[] = [];
  const add = (address: string) => {
    const key = pictureKeyOf(address);
    if (key === null || known.has(key)) {
      return;
    }
    const { protocol, pathname } = new URL(address);
    if (!/^https?:$/.test(protocol) || NOT_A_PRODUCT_PICTURE.test(decodeURIComponent(pathname))) {
      return;
    }
    known.add(key);
    found.push(address);
  };
  named.forEach(add);

  const hosts = new Set(images.map(image => parseUrl(image)?.hostname));
  const marks = [...images.slice(0, 3).flatMap(marksIn), ...(code?.match(/\d{5,}/g) ?? [])].map(
    mark => mark.toLowerCase(),
  );
  const isOfThisProduct = (address: string) => {
    const url = parseUrl(address);
    const path = url?.pathname.toLowerCase();
    return !!url && hosts.has(url.hostname) && marks.some(mark => path!.includes(mark));
  };
  if (!marks.length || !images.some(parseUrl)) {
    return found.slice(0, MOST);
  }
  for (const address of addressesIn(html)) {
    if (!PICTURE_FILE.test(address)) {
      continue;
    }
    if (isOfThisProduct(address)) {
      add(address);
    }
    if (found.length >= MOST) {
      break;
    }
  }
  return found;
}

/** Every address in the page, also those in scripts, where slashes are often escaped. */
function* addressesIn(html: string) {
  const text = html
    .replaceAll('\\u002F', '/')
    .replaceAll('\\/', '/')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"');
  for (const [address] of text.matchAll(/(?:https?:)?\/\/[^\s"'<>\\(),]{12,600}/g)) {
    yield address.startsWith('//') ? 'https:' + address : address;
  }
}

/** Pictures that carry the number of the colour in the address beside the product's own, as in goods_12_450535. */
export function inColour(url: string, images: string[], code?: string): string[] {
  const product = code?.match(/\d{5,}/)?.[0];
  if (!product) {
    return [];
  }
  const colours = [...new URL(url).searchParams]
    .filter(([name]) => /colou?r/i.test(name))
    .map(([, value]) => value.replace(/^COL/i, ''))
    .filter(value => /^\d{1,4}$/.test(value));
  return colours.flatMap(colour => {
    const colourBesideProduct = new RegExp(
      `(?:^|[_/-])${colour}[_-]${product}(?:\\D|$)|(?:^|\\D)${product}[_-]${colour}(?:\\D|$)`,
    );
    return images.filter(image => colourBesideProduct.test(new URL(image).pathname));
  });
}
