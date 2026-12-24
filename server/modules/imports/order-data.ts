// The schema.org Order data that some shops put into an email for mail programs.
import type { CheerioAPI } from 'cheerio';
import { colourIn, moneyIn, sizeIn, tidySize } from '../wardrobe/garment-words.ts';
import type { Line, Message, Order } from './order-types.ts';
import { tidyColour } from './product/names.ts';
import { jsonLd, microdata } from './product/structured-data.ts';

/** Whatever a shop wrote there. */
type Node = Record<string, any>;

const listOf = (value: any): any[] => {
  if (value === null || value === undefined) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
};
/** The words of a value that may be a text, a number, a list or an object with a name. */
function textOf(value: any): string | undefined {
  if (typeof value === 'string') {
    return value.replace(/\s+/g, ' ').trim() || undefined;
  }
  if (typeof value === 'number') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return textOf(value[0]);
  }
  return value && typeof value === 'object'
    ? textOf(value.name ?? value.value ?? value.url ?? value['@value'])
    : undefined;
}
const isA = (node: Node, type: RegExp) =>
  listOf(node['@type']).some(name => type.test(String(name)));

export function fromData($: CheerioAPI, message: Message): Partial<Order> | null {
  const nodes: Node[] = [...jsonLd($), ...microdata($)];
  const orders = nodes.filter(node => isA(node, /(?:^|\/)(?:Order|Invoice)$/i));
  for (const node of nodes) {
    if (isA(node, /ParcelDelivery/i)) {
      orders.push({ ...listOf(node.partOfOrder)[0], '@type': 'Order', shipped: node.itemShipped });
    }
  }
  if (!orders.length) {
    return null;
  }
  const [first] = orders;
  const status = String(first.orderStatus ?? '');
  const at = Date.parse(textOf(first.orderDate) ?? '');
  return {
    lines: orders
      .flatMap(offersOf)
      .map(lineOf)
      .filter(line => line !== null),
    id: textOf(first.orderNumber ?? first.confirmationNumber),
    ...(at > 0 && at <= message.date + 864e5 && { at }),
    ...(/Cancel/i.test(status) && { kind: 'cancel' as const }),
    ...(/Return/i.test(status) && { kind: 'return' as const }),
  };
}

const offersOf = (order: Node): Node[] => [
  ...listOf(order.acceptedOffer),
  ...listOf(order.orderedItem),
  ...listOf(order.shipped).map(product => ({ itemOffered: product })),
];

function lineOf(offer: Node): Line | null {
  const product = listOf(offer.itemOffered ?? offer.orderedItem)[0] ?? offer;
  const name = textOf(product.name);
  if (!name) {
    return null;
  }
  const brand = textOf(product.brand);
  const colour = textOf(product.color) ?? colourIn(name);
  const size = textOf(offer.size ?? product.size) ?? sizeAmongProperties(product) ?? sizeIn(name);
  const code = textOf(product.sku ?? product.productID ?? product.mpn);
  const image = textOf(product.image?.url ?? product.image?.contentUrl ?? product.image);
  const url = textOf(product.url);
  const count = parseInt(textOf(offer.eligibleQuantity ?? offer.orderQuantity) ?? '1') || 1;
  return {
    name,
    qty: Math.min(20, count),
    ...(brand && { brand }),
    ...(colour && { colour: tidyColour(colour) }),
    ...(size && { size: tidySize(size) }),
    ...priceOf(offer),
    ...(code && { code: code.slice(0, 40) }),
    ...(image && { image }),
    ...(url && { url }),
  };
}

const sizeAmongProperties = (product: Node) =>
  listOf(product.additionalProperty)
    .map(property => [textOf(property?.name) ?? '', textOf(property?.value) ?? ''])
    .find(([name]) => /size|größe|taille/i.test(name))?.[1];

function priceOf(offer: Node): Pick<Line, 'price' | 'currency'> {
  const details = listOf(offer.priceSpecification)[0];
  const currency = textOf(offer.priceCurrency ?? details?.priceCurrency);
  const amount = textOf(offer.price ?? details?.price);
  const money = moneyIn(`${currency ?? ''} ${amount ?? ''}`)[0];
  const asNumber = Number(amount?.replace(',', '.'));
  const price = asNumber > 0 ? asNumber : money?.price;
  return {
    ...(price !== undefined && { price }),
    currency: currency ?? money?.currency,
  };
}
