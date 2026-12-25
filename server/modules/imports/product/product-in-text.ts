// The product in page text that somebody copied by hand, because the shop keeps servers out.
import { hasAI } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { colourIn, moneyIn, typeOf, unkept } from '../../wardrobe/garment-words.ts';
import { askAboutText } from './ask-product.ts';
import { tidyColour, tidyName } from './names.ts';
import { careInText, fibresInText } from './page-text.ts';
import { codeIn } from './product-address.ts';
import type { Product } from './product-types.ts';
import { type Shop, shopNamed, shopOf } from './shops.ts';

const LONGEST_NAME = 90;

/** `sure`: a model has read it. The rules alone may be wrong about more. */
export async function productFromText(
  dresser: Dresser,
  text: string,
  url?: string,
): Promise<{ product: Product | null; sure: boolean }> {
  const shop = url ? shopOf(new URL(url).hostname) : (shopNamed(text) ?? { name: '', own: false });
  if (hasAI()) {
    try {
      const product = await askAboutText(dresser, text, url ?? '', shop);
      if (product) {
        return { product, sure: true };
      }
    } catch (error) {
      if (!(error instanceof Fail)) {
        throw error;
      }
    }
  }
  return { product: productByRules(text, url, shop), sure: false };
}

function productByRules(text: string, url: string | undefined, shop: Shop): Product | null {
  const name = nameIn(text);
  if (!name) {
    return null;
  }
  const fromName = text.slice(Math.max(0, text.indexOf(name)));
  const money = moneyIn(fromName)[0] ?? moneyIn(text)[0];
  const colour = colourInText(text) ?? colourIn(name) ?? undefined;
  const care = careInText(text);
  const code = (url && codeIn(url)) || codeInText(text);
  return {
    name: tidyName(name, undefined, shop.name, colour),
    ...(shop.own && { brand: shop.name }),
    ...(colour && { colour: tidyColour(colour) }),
    ...(money && { price: money.price, currency: money.currency }),
    sizes: [],
    comp: fibresInText(text),
    ...(care && { care }),
    images: [],
    ...(code && { code }),
    url: url ?? '',
    shop: shop.name,
    how: 'text',
  };
}

/** The first line that names a garment. Something that Dresser does not keep counts when it stands at the top, so that it can be refused. */
function nameIn(text: string) {
  const lines = text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
  const short = lines.filter(line => line.length < LONGEST_NAME);
  const top = lines
    .slice(0, 3)
    .find(line => line.length < LONGEST_NAME && (typeOf(line) || unkept(line)));
  if (top && unkept(top)) {
    return top;
  }
  const isPlain = (line: string) => line.length > 4 && !/[:?]|%|\.$/.test(line);
  return short.find(line => typeOf(line) && isPlain(line)) ?? short.find(line => typeOf(line));
}
const colourInText = (text: string) =>
  /(?:colou?r|farbe|couleur|kolor)\s*:?\s*\n?\s*([\p{L}][\p{L} /-]{2,30})/iu.exec(text)?.[1];
const codeInText = (text: string) =>
  /(?:art(?:icle|ikel)?\.?\s*(?:no|nr|number|nummer)\.?|product (?:code|id|number)|ref(?:erence)?\.?|style|kod produktu|(?:nr|numer) (?:artykułu|produktu|katalogowy)|indeks)\s*:?\s*([A-Z\d][A-Z\d/.-]{4,20})/i.exec(
    text,
  )?.[1];
