// What was bought, from an order email, a receipt or their text: schema.org data first, then the layout of the message, then a model for what is left.
// Pictures and links always come from the message itself, never from a model, and nothing a model returns counts unless its words stand in the text.
import { type CheerioAPI, load } from 'cheerio';
import type { Item } from '../../../shared/types.ts';
import {
  colourIn,
  describe,
  moneyIn,
  sizeIn,
  tidySize,
  typeOf,
} from '../wardrobe/garment-words.ts';
import { fromLayout } from './order-layout.ts';
import { messageText } from './order-model.ts';
import { orderId } from './order-number.ts';
import { calm, fromText } from './order-text.ts';
import { type OrderShop, squash, wearable } from './order-tidy.ts';
import type { Line, Message, Order, OrderKind } from './order-types.ts';
import { isAdvert, kindOf } from './order-words.ts';
import { tidyColour } from './product/names.ts';
import { codeIn } from './product/product-address.ts';
import { shopNamed, shopOf } from './product/shops.ts';
import { jsonLd, microdata } from './product/structured-data.ts';

// The schema.org Order data that some shops put into an email for mail programs.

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

function fromData($: CheerioAPI, message: Message): Partial<Order> | null {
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

export { askReceipt, believe, forModel, type Said, understand } from './order-model.ts';
export { dateIn, orderId } from './order-number.ts';
export { fromText } from './order-text.ts';
export { clean } from './order-tidy.ts';
export type { Line, Message, Order, OrderKind } from './order-types.ts';
export { kindOf } from './order-words.ts';

/** Everything the rules can tell about one message. */
export function readOrder(message: Message): Order {
  const text = (message.html ? messageText(message.html) : calm(message.text)).slice(0, 40_000);
  const start = text.slice(0, 700);
  const host = shopHost(message, text);
  const shop = shopFrom(message, host, start);
  const data = message.html ? fromData(load(message.html), message) : null;
  const kind = kindFrom(message.subject, start, data);

  const found = kind === 'other' ? [] : linesIn(message, text, data);
  const lines = wearable(found, shop);
  const hasPrices = moneyIn(text).some(money => money.price > 2);
  const isUnclear = (line: Line) => !typeOf(line.name) || (!line.size && line.price === undefined);
  return {
    shop: shop.name,
    own: shop.own,
    ...(host && { host }),
    id:
      data?.id?.toUpperCase() ??
      orderId(message.subject) ??
      orderId(text) ??
      shortOrderNumber(`${message.subject}\n${start}`),
    at: data?.at ?? message.date,
    kind,
    lines,
    how: data?.lines?.length ? 'data' : 'layout',
    thin:
      kind !== 'other' &&
      (!found.length || lines.some(isUnclear)) &&
      (hasPrices || kind !== 'order'),
  };
}

/** "Order #1042" of a small shop. */
const shortOrderNumber = (text: string) =>
  /(?:order|bestellung|commande|pedido) (?:no\.? )?#([A-Z]{0,4}\d{3,6})\b/i
    .exec(text)?.[1]
    .toUpperCase();

/** The mail domain of the shop: of the sender, or of the message that somebody forwarded. */
function shopHost(message: Message, text: string) {
  const sender = message.from.split('@').at(-1) ?? '';
  const forwarded =
    /(?:^|\n)\s*\*?(?:From|Von|De|Da|Van)\s*:?\*?\s*[^\n]*?@([\w.-]+\.\w+)/i.exec(text)?.[1] ?? '';
  return [sender, forwarded].find(host => host && shopOf(host).known) || sender;
}

function shopFrom(message: Message, host: string, start: string): OrderShop {
  const byHost = shopOf(host);
  const named = shopNamed(`${message.subject}\n${start}`);
  if (named && !byHost.known) {
    return { name: named.name, own: named.own };
  }
  // "Hollin Knit Orders" from hollinknit.com writes its name better than its address does
  const sender = message.name
    ?.replace(/\s+(?:order|orders|customer|shop|store|team|uk|gmbh|ltd)\b.*$/i, '')
    .trim();
  const isSameName = !!sender && squash(sender) === squash(byHost.name);
  return {
    name: !byHost.known && isSameName ? sender : byHost.name,
    own: byHost.own,
  };
}

/** The subject says what a message is about, unless its first lines or its data know better. */
function kindFrom(subject: string, start: string, data: Partial<Order> | null): OrderKind {
  if (data?.kind) {
    return data.kind;
  }
  const bySubject = kindOf(subject);
  const byStart = kindOf(start.split('\n').slice(0, 6).join(' '));
  if (bySubject === 'order') {
    const isBack = byStart === 'return' || byStart === 'cancel';
    const isReturnPolicy = /30 (?:days|tage|jours)/i.test(start);
    return isBack && !isReturnPolicy ? byStart : 'order';
  }
  if (bySubject !== 'other') {
    return bySubject;
  }
  const kind = isAdvert(subject) ? 'other' : byStart;
  return data && kind === 'other' ? 'order' : kind;
}

function linesIn(message: Message, text: string, data: Partial<Order> | null): Line[] {
  const layout = message.html ? fromLayout(message.html) : [];
  if (data?.lines?.length) {
    return data.lines.map(line => withLayout(line, layout));
  }
  return layout.length ? layout : fromText(text);
}

/** What the data leaves out, such as a picture, may stand in the layout. */
function withLayout(line: Line, layout: Line[]): Line {
  const same = layout.find(
    other => squash(other.name) === squash(line.name) || (!!line.code && line.code === other.code),
  );
  const stated = Object.entries(line).filter(([, value]) => value !== undefined);
  return { ...same, ...(Object.fromEntries(stated) as unknown as Line) };
}

/** The part of an item that an order line states. */
export function lineItem(
  line: Line,
  order: { shop: string; at?: number; currency: string; from: 'order' | 'receipt' },
): { item: Partial<Item>; unsure: string[] } {
  const src: NonNullable<Item['src']> = {};
  const item: Partial<Item> = {
    ...describe(line.name, line.colour),
    name: line.name,
    ...(line.brand && { brand: line.brand }),
    ...(line.size && { size: line.size }),
    ...(line.price !== undefined && {
      price: line.price,
      currency: line.currency ?? order.currency,
    }),
    ...(line.code && { code: line.code }),
    ...(order.shop && { store: order.shop }),
    ...(line.url && codeIn(line.url) && { url: line.url }),
    ...(order.at && { bought: order.at }),
    src,
  };
  for (const key of ['name', 'brand', 'size', 'price', 'code'] as const) {
    if (item[key] !== undefined) {
      src[key] = order.from;
    }
  }
  if (line.colour) {
    src.colour = order.from;
  } else if (item.colour) {
    src.colour = 'guess';
  }
  if (item.type) {
    src.type = 'guess';
  }
  const unsure = [
    ...(!item.type ? ['type'] : []),
    ...(!item.size && item.type !== 'bag' ? ['size'] : []),
    ...(!item.colour ? ['colour'] : []),
  ];
  return { item, unsure };
}
