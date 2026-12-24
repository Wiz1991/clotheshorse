// What was bought, from an order email, a receipt or their text: schema.org data first, then the layout of the message, then a model for what is left.
// Pictures and links always come from the message itself, never from a model, and nothing a model returns counts unless its words stand in the text.
import { type CheerioAPI, load } from 'cheerio';
import { z } from 'zod';
import { TYPES } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { apart } from '../../core/isolate.ts';
import { Fail } from '../../core/store.ts';
import {
  colourIn,
  describe,
  hexOf,
  isSize,
  moneyIn,
  notClothes,
  sizeIn,
  tidySize,
  typeOf,
} from '../wardrobe/garment-words.ts';
import {
  codeIn,
  jsonLd,
  looksLikePicture,
  microdata,
  pageText,
  shopNamed,
  shopOf,
  tidyColour,
  tidyName,
} from './product.ts';

export interface Line {
  name: string;
  brand?: string;
  colour?: string;
  size?: string;
  price?: number;
  currency?: string;
  code?: string;
  image?: string;
  url?: string;
  qty: number;
}
export type OrderKind = 'order' | 'return' | 'cancel' | 'other';
export interface Order {
  kind: OrderKind;
  shop: string;
  own: boolean;
  host?: string;
  id?: string;
  at: number;
  lines: Line[];
  how:
    | 'data'
    | 'layout'
    | 'ai' /** clothes were expected but the rules are not sure they saw all of them */;
  thin: boolean;
}
export interface Message {
  from: string /** the sender's name */;
  name?: string;
  subject: string;
  date: number;
  html?: string;
  text: string;
}

const RETURN =
  /\b(?:we(?:'ve| have) (?:received|got|processed) your return|your return (?:has been|is|was|request)|returns? (?:received|confirm|processed|complete|request|registered)|refund(?:ed)?\b|(?:rücksendung|retoure|rückgabe) (?:ist |wurde )?(?:erhalten|eingegangen|bestätig|bearbeitet)|deine? (?:rücksendung|retoure)|erstattung|remboursement|retour (?:reçu|confirmé|enregistré)|devolución|reembolso|reso (?:ricevuto|confermato)|rimborso)/i;
const CANCEL =
  /\b(?:order|item|bestellung|commande|pedido|ordine)\b[^.\n]{0,40}\b(?:cancell?ed|cancellation|storniert|stornierung|annulée?|annulation|cancelado|annullato)\b|\b(?:cancell?ed|cancellation|storniert|stornierung|annulation)\b[^.\n]{0,30}\b(?:order|item|bestellung|commande)\b/i;
const ORDER =
  /order (?:confirm|receiv|number|no\b|placed|summary|details|is |has )|(?:thank(?:s| you) for|confirm(?:ing|ation of)?) (?:your|shopping|the) ?(?:order|purchase|shopping)?|your (?:.{0,20} )?(?:order|purchase|receipt|e-?receipt|invoice)\b|\be-?receipt\b|bestell(?:ung|bestätigung|eingang)|auftragsbestätigung|rechnung|kaufbeleg|(?:confirmation|récapitulatif) de (?:votre )?commande|votre (?:commande|achat)|commande (?:confirm|expédi|n)|(?:confirmación|resumen) de(?:l| tu)? pedido|tu (?:pedido|compra)|conferma (?:d(?:'|ell'))?ordine|il tuo ordine|bevestiging van je bestelling|je bestelling|orderbekräftelse|din (?:order|beställning)|(?:has|have) (?:been )?(?:shipped|dispatched)|on its way|\[?order ?#/i;
const SALE =
  /\b(?:\d{1,2}\s?% off|sale\b|new in\b|just landed|last chance|wish ?list|back in stock|order (?:now|by|today)|shop (?:now|the)|left (?:in|something)|your (?:basket|bag|cart)|how was your|review your|rate your|survey|bewerte|jetzt bestellen|newsletter)/i;
/** What a subject line promises. 'other' is not worth opening. */
export function kindOf(subject: string): OrderKind {
  const s = subject.replace(/^(?:(?:fwd?|wg|tr|re|aw)\s*:\s*)+/i, '');
  return RETURN.test(s)
    ? 'return'
    : CANCEL.test(s)
      ? 'cancel'
      : SALE.test(s) && !/confirm|bestätig|\d{6}/i.test(s)
        ? 'other'
        : ORDER.test(s)
          ? 'order'
          : 'other';
}
const TOTAL =
  /^(?:sub ?-?total|total|grand total|order total|amount|vat|tax|incl|shipping|delivery|postage|discount|promo|voucher|saving|payment|paid|refund|balance|change\b|card\b|visa\b|mastercard|cash\b|paypal|klarna|zwischensumme|gesamt|summe|versand|mwst|rabatt|zahlung|bezahlt|sous-total|livraison|tva|remise|paiement|envío|iva|descuento|totale|spedizione|sconto|subtotaal|verzend)/i;
const ALSO =
  /you (?:may|might) (?:also )?(?:like|love)|(?:others|customers|people) also (?:bought|viewed|like)|recommended for you|complete the look|wear (?:it )?with|goes well with|recently viewed|das könnte dir|passt dazu|vous (?:aimerez|pourriez) aussi|complétez (?:le|votre) look|también te (?:puede|podría)|potrebbe(?:ro)? (?:piacerti|interessarti)|more (?:to love|like this)|new season|trending/i;
const LABEL =
  /^\s*(colou?rs?|farbe|couleur|colore|kleur|färg|sizes?|größe|grösse|gr\.|taille|talla|taglia|maat|storlek|qty|quantity|menge|anzahl|quantité|qté|cantidad|quantità|aantal|antal|price|unit price|preis|einzelpreis|prix(?: unitaire)?|precio|prezzo|prijs|pris|(?:product|item|article|style|model)\s*(?:code|no\.?|nr\.?|number|id|ref\.?)|style(?=\s+[A-Z]{2}\d)|art\.?(?:ikel)?\s*-?\s*(?:nr|no|nummer)\.?|réf(?:érence)?\.?|ref\.?|referencia|sku|brand|marke|marque)\s*[:.#]?\s*(.*)$/i;
const what = (l: string) =>
  /^(?:colou?r|farbe|couleur|colore|kleur|färg)/i.test(l)
    ? 'colour'
    : /^(?:size|gr|taille|talla|taglia|maat|storlek)/i.test(l)
      ? 'size'
      : /^(?:qty|quant|menge|anzahl|qté|cantidad|aantal|antal)/i.test(l)
        ? 'qty'
        : /price|preis|prix|precio|prezzo|prijs|pris/i.test(l)
          ? 'price'
          : /^(?:brand|marke|marque)/i.test(l)
            ? 'brand'
            : 'code';
const CODE =
  /^(?:[A-Z]{0,3}\d{4}\/\d{3}(?:\/\d{2,3}){0,2}|\d{7,13}|[A-Z]{2}\d{4}-\d{3}|[A-Z]{1,4}\d{4,8}[A-Z]?|[A-Z]?\d{2}\/\d{4}[A-Z]?)$/;

/** Turns the lines around one product into a line of the order. Returns null when they do not describe one. */
export function readLines(raw: string[], strict = true): Line | null {
  const lines = raw
    .flatMap(l => l.split(/\s*[|·•]\s*|\t+/))
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(l => l && l.length < 200);
  const o: Line = { name: '', qty: 1 };
  const prices: { price: number; currency?: string }[] = [];
  const names: string[] = [];
  let total = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const m = LABEL.exec(l);
    if (TOTAL.test(l) && !/^total\s*:?\s*$/i.test(l) && (o.name || names.length)) {
      break;
    }
    if (TOTAL.test(l)) {
      continue;
    }
    // a label counts when something follows it: "Size: M", or "Size" with "M" on the next line
    if (
      m &&
      (/[:.#]/.test(l.slice(m[1].length, m[1].length + 2)) ||
        !m[2] ||
        what(m[1]) !== 'size' ||
        isSize(m[2]))
    ) {
      const k = what(m[1]);
      const both = /^(?:colou?r|farbe|couleur)\s*[/&]\s*(?:size|größe|taille)/i.test(l);
      let v = m[2].replace(/^[:/\s]+/, '').trim();
      if (!v && i + 1 < lines.length && !LABEL.test(lines[i + 1])) {
        v = lines[++i];
      }
      if (!v) {
        continue;
      }
      if (both) {
        const [c, s] = l.replace(/^[^:]*:\s*/, '').split(/\s*[/,]\s*/);
        if (c) {
          o.colour ??= tidyColour(c);
        }
        if (s && isSize(s)) {
          o.size ??= tidySize(s);
        }
        continue;
      }
      if (k === 'colour') {
        const [c, ...rest] = v.split(/\s*,\s*|\s+(?=(?:size|größe|taille)\b)/i);
        o.colour ??= tidyColour(c);
        const s = rest.map(x => sizeIn(x) ?? (isSize(x) ? tidySize(x) : null)).find(Boolean);
        if (s) {
          o.size ??= s;
        }
      } else if (k === 'size') {
        const t = sizeIn('size ' + v) ?? (isSize(v) ? tidySize(v) : v.length < 14 ? v : undefined);
        if (t) {
          o.size ??= t;
        }
      } else if (k === 'qty') {
        const n = parseInt(v);
        if (n > 0 && n < 21) {
          o.qty = n;
        }
        prices.push(...moneyIn(v));
      } else if (k === 'price') {
        prices.push(...moneyIn(v));
      } else if (k === 'brand') {
        o.brand ??= v.slice(0, 60);
      } else if (/\d{4}/.test(v)) {
        o.code ??= v.split(' ')[0].slice(0, 40);
      }
      continue;
    }
    // "0 7545/300 403 M" on a till: article, colour, size
    const till = /^(?:\d\s)?(\d{4}\/\d{3})(?:[\s/]+(\d{3}))?(?:\s+(\S{1,5}))?$/.exec(l);
    if (till) {
      o.code ??= [till[1], till[2]].filter(Boolean).join('/');
      if (till[3] && isSize(till[3])) {
        o.size ??= tidySize(till[3]);
      }
      continue;
    }
    // "T-shirt 2 x 9,99", "Heavy tee × 2"
    const more =
      /^(.*\p{L}.*?)\s+(\d{1,2})\s?[x×]\s?(?=[£€$]?\s?\d+[.,]\d{2})(.*)$/iu.exec(l) ??
      /^(.*\p{L}.*?)\s+[x×]\s?(\d{1,2})()$/iu.exec(l);
    if (more && +more[2] > 0 && +more[2] < 21) {
      o.qty = +more[2];
      if (!more[3]) {
        total = true;
      }
      const each = /\d+[.,]\d{2}/.exec(more[3])?.[0];
      if (each) {
        prices.push({ price: +each.replace(',', '.'), currency: moneyIn(l)[0]?.currency });
        lines[i] = more[1];
      } else {
        lines[i] = more[1];
      }
      i--;
      continue;
    }
    const q =
      /^(\d{1,2})\s*(?:x|×|stk\.?|pcs?\.?)\s*(.*)$/i.exec(l) ?? /^(?:x|×)\s*(\d{1,2})()$/i.exec(l);
    const body = q ? q[2] : l;
    const money = moneyIn(
      body.replace(/[-–−]\s?(?=[£€$]?\s?\d)/g, m2 =>
        /\d$/.test(body.slice(0, body.indexOf(m2)).trim()) ? m2 : '− ',
      ),
    );
    if (q) {
      o.qty = Math.min(20, +q[1] || 1);
    }
    if (money.length && !/[-–−]\s?[£€$]?\s?\d/.test(body)) {
      prices.push(...money);
    }
    const rest = money
      .reduce((s, x) => s.replace(x.text, ' '), body.replace(/\u00a0/g, ' '))
      .replace(/\s+/g, ' ')
      .replace(/^[\s,:;–-]+|[\s,:;–-]+$/g, '')
      .trim();
    if (!rest || (rest.length < 2 && !isSize(rest))) {
      continue;
    }
    if (CODE.test(rest)) {
      o.code ??= rest;
      continue;
    }
    if (/^\d{1,2}$/.test(rest) && +rest < 26) {
      if (o.name || names.length) {
        if (!q && +rest > 3 && !o.size) {
          o.size = rest;
        }
      }
      continue;
    } // a small number alone is a count more often than a size
    if (isSize(rest)) {
      o.size ??= tidySize(rest);
      continue;
    }
    const parts = rest.split(/\s*[,/]\s*/).filter(p => {
      const n = /^(?:qty|quantity|menge|anzahl|qté)\s*:?\s*(\d{1,2})$/i.exec(p);
      if (n) {
        o.qty = Math.min(20, +n[1] || 1);
      }
      return !n;
    });
    if (
      parts.length > 1 &&
      parts.length < 4 &&
      parts.some(isSize) &&
      parts.every(p => isSize(p) || (!!hexOf(p) && !typeOf(p)) || CODE.test(p))
    ) {
      for (const p of parts) {
        if (isSize(p)) {
          o.size ??= tidySize(p);
        } else if (CODE.test(p)) {
          o.code ??= p;
        } else {
          o.colour ??= tidyColour(p);
        }
      }
      continue;
    }
    if (hexOf(rest) && !typeOf(rest) && rest.length < 32) {
      o.colour ??= tidyColour(rest.replace(/\s+\d{3}$/, ''));
      continue;
    }
    const s = sizeIn(rest);
    if (s && !typeOf(rest)) {
      o.size ??= s;
      continue;
    }
    if (
      /^(?:in stock|free|gratis|view|track|return|details|item|items|article|artikel|product|description|new|sale|men|women|unisex|https?:.*|.*@.*\..*)$/i.test(
        rest,
      ) ||
      !/\p{L}{3}/u.test(rest) ||
      rest.length > 110
    ) {
      continue;
    }
    names.push(rest);
    if (s) {
      o.size ??= s;
    }
  }
  const name =
    names.find(n => typeOf(n) && !/[.!?]$/.test(n) && n.split(' ').length < 14) ??
    (strict ? undefined : names.find(n => !/[.!?:]$/.test(n) && n.split(' ').length < 9));
  if (!name) {
    return null;
  }
  const tail = /^(.*?)[\s,–-]+(?:size|größe|taille)\s*:?\s*\S+(?:\s\S+)?$/i.exec(name)?.[1];
  o.name = tail && typeOf(tail) ? tail : name;
  const no = /^(.*\S)\s+(\S+)$/.exec(o.name);
  if (no && CODE.test(no[2]) && typeOf(no[1])) {
    o.code ??= no[2];
    o.name = no[1];
  }
  // "501 Original Fit Jeans, Dark Stonewash, 32W / 32L"
  const bits = o.name.split(/\s*,\s*/);
  if (bits.length > 1 && typeOf(bits[0])) {
    while (bits.length > 1) {
      const b = bits.at(-1)!;
      if (isSize(b)) {
        o.size ??= tidySize(b);
      } else if (hexOf(b) && !typeOf(b)) {
        o.colour ??= tidyColour(b);
      } else {
        break;
      }
      bits.pop();
    }
    o.name = bits.join(', ');
  }
  // tills print the size after the name without a label: "Slim fit jeans 32/32". For shoes a bare number may be the model.
  const end = /^(.*\S)[\s,–-]+(\S+)$/.exec(o.name);
  if (
    end &&
    typeOf(end[1]) &&
    (/^(?:[2-5]?X{0,3}[SL]|M|S\/M|M\/L|L\/XL|W?\d{2}\s?[/xX]\s?L?\d{2}|\d{2}(?:R|L|S|in))$/.test(
      end[2],
    ) ||
      (/^(?:2[6-9]|[3-5]\d|6[0-2])$/.test(end[2]) && TYPES[typeOf(end[1])!].slot !== 'shoes'))
  ) {
    o.size ??= tidySize(end[2]);
    o.name = end[1];
  }
  const c = o.colour ?? colourIn(o.name);
  if (c) {
    o.colour = c;
  }
  const unit = prices.map(p => p.price);
  if (unit.length) {
    o.price = Math.min(...unit);
    if (
      o.qty > 1 &&
      unit.length === 1 &&
      prices.length === 1 &&
      (total || raw.some(l => /total|summe/i.test(l)))
    ) {
      o.price = +(o.price / o.qty).toFixed(2);
    }
    o.currency = prices.find(p => p.currency)?.currency;
  }
  return o;
}
const enough = (l: Line | null): l is Line =>
  !!l && !!l.name && (l.price !== undefined || !!l.size || !!l.code);
const str = (x: any): string | undefined =>
  typeof x === 'string'
    ? x.replace(/\s+/g, ' ').trim() || undefined
    : typeof x === 'number'
      ? String(x)
      : Array.isArray(x)
        ? str(x[0])
        : x && typeof x === 'object'
          ? str(x.name ?? x.value ?? x.url ?? x['@value'])
          : undefined;
const arr = (x: any): any[] => (x === null || x === undefined ? [] : Array.isArray(x) ? x : [x]);

/** schema.org Order data, which some shops put in for mail programs. */
function fromData($: CheerioAPI, m: Message): Partial<Order> | null {
  const nodes = [...jsonLd($), ...microdata($)];
  const is = (n: any, re: RegExp) => arr(n['@type']).some(t => re.test(String(t)));
  const orders = nodes.filter(n => is(n, /(?:^|\/)(?:Order|Invoice)$/i));
  for (const n of nodes) {
    if (is(n, /ParcelDelivery/i)) {
      orders.push({ ...arr(n.partOfOrder)[0], '@type': 'Order', shipped: n.itemShipped });
    }
  }
  if (!orders.length) {
    return null;
  }
  const lines: Line[] = [];
  for (const o of orders) {
    for (const x of [
      ...arr(o.acceptedOffer),
      ...arr(o.orderedItem),
      ...arr(o.shipped).map(p => ({ itemOffered: p })),
    ]) {
      const p = arr(x.itemOffered ?? x.orderedItem)[0] ?? x;
      const name = str(p.name);
      if (!name) {
        continue;
      }
      const spec = arr(x.priceSpecification)[0];
      const money = moneyIn(
        `${str(x.priceCurrency ?? spec?.priceCurrency) ?? ''} ${str(x.price ?? spec?.price) ?? ''}`,
      )[0];
      const price = Number(str(x.price ?? spec?.price)?.replace(',', '.'));
      const props = arr(p.additionalProperty).map(a => [str(a?.name) ?? '', str(a?.value) ?? '']);
      const size =
        str(x.size ?? p.size) ??
        props.find(a => /size|größe|taille/i.test(a[0]))?.[1] ??
        sizeIn(name) ??
        undefined;
      const img = str(p.image?.url ?? p.image?.contentUrl ?? p.image);
      const url = str(p.url);
      const colour = str(p.color) ?? colourIn(name) ?? undefined;
      const qty = parseInt(str(x.eligibleQuantity ?? x.orderQuantity) ?? '1') || 1;
      lines.push({
        name,
        qty: Math.min(20, qty),
        ...(str(p.brand) && { brand: str(p.brand) }),
        ...(colour && { colour: tidyColour(colour) }),
        ...(size && { size: tidySize(size) }),
        ...((price > 0 || money) && { price: price > 0 ? price : money!.price }),
        currency: str(x.priceCurrency ?? spec?.priceCurrency) ?? money?.currency,
        ...(str(p.sku ?? p.productID ?? p.mpn) && {
          code: str(p.sku ?? p.productID ?? p.mpn)!.slice(0, 40),
        }),
        ...(img && { image: img }),
        ...(url && { url }),
      });
    }
  }
  const o = orders[0];
  const st = String(o.orderStatus ?? '');
  const at = Date.parse(str(o.orderDate) ?? '');
  return {
    lines,
    id: str(o.orderNumber ?? o.confirmationNumber),
    ...(at > 0 && at <= m.date + 864e5 && { at }),
    ...(/Cancel/i.test(st) && { kind: 'cancel' as const }),
    ...(/Return/i.test(st) && { kind: 'return' as const }),
  };
}
/** Products as laid out in the message: a picture with its text, or one table row each. */
function fromLayout(html: string): Line[] {
  const $ = load(html);
  $(
    'script,style,head,del,s,strike,[style*="line-through"],[style*="display:none"],[style*="display: none"]',
  ).remove();
  $('br').replaceWith('\n');
  $('td,th').append('\t');
  $('p,div,li,tr,h1,h2,h3,h4,h5,span').append('\n');
  // everything after "You may also like" is an advert
  let over = false;
  let tries = 0;
  for (const e of $('body *').toArray()) {
    if (over) {
      $(e).attr('data-ad', '1');
    } else if (
      tries < 25 &&
      ALSO.test(
        $(e)
          .contents()
          .filter((_, n) => n.type === 'text')
          .text(),
      ) &&
      tries++ >= 0 &&
      moneyIn($(e).nextAll().text() + $(e).parentsUntil('body').nextAll().text()).length
    ) {
      over = true;
    }
  }
  const size = (e: any) => {
    const w =
      $(e).attr('width') ?? /(?:^|;)\s*width:\s*(\d+)px/.exec($(e).attr('style') ?? '')?.[1];
    const h = $(e).attr('height');
    return Math.min(+(w && /^\d+$/.test(w) ? w : 999), +(h && /^\d+$/.test(h) ? h : 999));
  };
  const src = (e: any) =>
    ($(e).attr('src') ?? $(e).attr('data-src') ?? '').replaceAll('&amp;', '&');
  const pics = $('img')
    .toArray()
    .filter(
      e =>
        !$(e).attr('data-ad') &&
        size(e) >= 48 &&
        (src(e).startsWith('cid:') || looksLikePicture(src(e))),
    );
  const text = (e: any) =>
    $(e)
      .text()
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean);
  const used = new Set<any>();
  const out: Line[] = [];
  for (const im of pics.slice(0, 200)) {
    let el = $(im).parent();
    let best: Line | null = null;
    let at: any = null;
    const alt = $(im).attr('alt')?.trim();
    for (let up = 0; up < 9 && el.length && !el.is('body'); up++, el = el.parent()) {
      if (
        el
          .find('img')
          .toArray()
          .filter(x => pics.includes(x) && src(x) !== src(im)).length
      ) {
        break;
      }
      const l =
        readLines([...(alt && typeOf(alt) && alt.length < 90 ? [] : []), ...text(el)]) ??
        (alt && typeOf(alt) && alt.length < 90 ? readLines([alt, ...text(el)]) : null);
      if (enough(l)) {
        const better =
          !best ||
          (l.price !== undefined && best.price === undefined) ||
          (l.size && !best.size) ||
          (l.colour && !best.colour);
        if (better) {
          best = l;
          at = el[0];
        }
        if (best!.price !== undefined && best!.size) {
          break;
        }
      }
    }
    if (!best || used.has(at)) {
      continue;
    }
    used.add(at);
    const href =
      $(im).closest('a').attr('href') ??
      $(at)
        .find('a')
        .toArray()
        .map(a => $(a).attr('href'))
        .find(h => h && codeIn(h));
    out.push({
      ...best,
      image: src(im),
      ...(href && /^https?:/.test(href) && { url: href.replaceAll('&amp;', '&') }),
    });
  }
  if (out.length) {
    return out;
  }
  // no pictures: a table whose first row names the columns
  for (const t of $('table')
    .toArray()
    .filter(t => !$(t).find('table').length && !$(t).attr('data-ad'))) {
    const rows = $(t)
      .find('tr')
      .toArray()
      .map(r =>
        $(r)
          .find('td,th')
          .toArray()
          .map(c => $(c).text().replace(/\s+/g, ' ').trim()),
      );
    const head = rows.findIndex(r => r.filter(c => LABEL.test(c) && c.length < 24).length > 1);
    for (const r of rows.slice(head + 1)) {
      const l = readLines(
        head >= 0
          ? r.flatMap((c, i) =>
              LABEL.test(rows[head][i] ?? '') && c ? [`${rows[head][i]}: ${c}`] : [c],
            )
          : r,
      );
      if (l && l.price !== undefined && enough(l)) {
        out.push(l);
      }
    }
  }
  return out;
}
/** Long runs of blank space say nothing and make the patterns here very slow. */
const calm = (s: string) =>
  s
    .replace(/[^\S\n]{2,}/g, x => (x.includes('\t') ? '\t' : '  '))
    .replace(/(?:\n[^\S\n]?){4,}/g, '\n\n\n');
/** Products in plain text: a name, then its details until the next name. */
export function fromText(text: string): Line[] {
  const all = calm(text)
    .split('\n')
    .map(l => l.trim());
  const end = all.findIndex(l => ALSO.test(l));
  const lines = (end > 3 ? all.slice(0, end) : all).filter(l => !/^[-_=*.\s]{3,}$/.test(l));
  const start = lines
    .map((l, i) => {
      const bare = l.replace(/^\d{1,2}\s*[x×]\s*/i, '');
      return (typeOf(bare) &&
        !LABEL.test(l) &&
        !TOTAL.test(l) &&
        !/[.!?:]$/.test(l) &&
        l.length < 100 &&
        bare.split(' ').length < 13) ||
        (!!l && notClothes(l) && l.length < 60 && !TOTAL.test(l))
        ? i
        : -1;
    })
    .filter(i => i >= 0);
  const out: Line[] = [];
  start.forEach((s, n) => {
    const l = readLines(lines.slice(s, Math.min(start[n + 1] ?? lines.length, s + 10)));
    if (enough(l) && (l.price !== undefined || l.code || (l.size && l.colour))) {
      out.push(l);
    }
  });
  return out;
}
/** Order number: at least five characters with four digits in them. */
export function orderId(s: string): string | undefined {
  s = s.replace(/\s+/g, ' ');
  for (const m of s.matchAll(
    /(?:order|bestell(?:ung|nummer|-?nr)?|auftrag(?:snummer)?|commande|pedido|ordine|bestelling|beställning|receipt|beleg|rechnung|invoice|transaction)\s*(?:confirmation|bestätigung)?\s*(?:no|nr|number|nummer|num(?:éro|ero)?|n[°º]|id|ref(?:erence)?|#)?\.?\s*[:#]*\s*#?([A-Z0-9][A-Z0-9-]{4,24})\b/gi,
  )) {
    if ((m[1].match(/\d/g)?.length ?? 0) >= 4 && !/^\d{1,2}-\d{1,2}-\d{2,4}$/.test(m[1])) {
      return m[1].toUpperCase();
    }
  }
  const m = /num(?:éro|ero|ber)\s+de\s+(?:commande|pedido)\s*:?\s*([A-Z0-9][A-Z0-9-]{4,24})/i.exec(
    s,
  );
  return m && (m[1].match(/\d/g)?.length ?? 0) >= 4 ? m[1].toUpperCase() : undefined;
}
const MONTHS: [RegExp, number][] = [
  [/^jan/, 0],
  [/^f[eé][bv]/, 1],
  [/^m(?:ar|är|rz)/, 2],
  [/^a(?:pr|vr|br)/, 3],
  [/^ma[iyg]/, 4],
  [/^(?:jun|juin|giu)/, 5],
  [/^(?:jul|juil|lug)/, 6],
  [/^(?:aug|ao[uû]|ago)/, 7],
  [/^(?:sep|set)/, 8],
  [/^o[ck]t|^ott/, 9],
  [/^nov/, 10],
  [/^d[eéi][czs]/, 11],
];
/** A date written in a receipt. Day before month, except when that is impossible. */
export function dateIn(s: string, now = Date.now()): number | undefined {
  const ok = (y: number, m: number, d: number) => {
    const t = new Date(y < 100 ? 2000 + y : y, m, d, 12).getTime();
    return m >= 0 && m < 12 && d > 0 && d < 32 && t < now + 864e5 && t > now - 15 * 365 * 864e5
      ? t
      : undefined;
  };
  for (const m of s.matchAll(
    /\b(\d{4})-(\d{2})-(\d{2})\b|\b(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b|\b(\d{1,2})(?:st|nd|rd|th|\.)?\s+([a-zéûä]{3,10})\.?,?\s+(\d{4})\b|\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi,
  )) {
    const mon = (w: string) => MONTHS.find(([re]) => re.test(w.toLowerCase()))?.[1] ?? -1;
    const t = m[1]
      ? ok(+m[1], +m[2] - 1, +m[3])
      : m[4]
        ? (ok(+m[6], +m[5] - 1, +m[4]) ?? ok(+m[6], +m[4] - 1, +m[5]))
        : m[7]
          ? ok(+m[9], mon(m[8]), +m[7])
          : ok(+m[12], mon(m[10]), +m[11]);
    if (t) {
      return t;
    }
  }
}

/** Everything the rules can tell about one message. */
export function readOrder(m: Message): Order {
  const text = (
    m.html
      ? pageText(m.html.replace(/<\/?(?:header|footer|nav)\b[^>]*>/gi, '<div>'), 40_000)
      : calm(m.text)
  ).slice(0, 40_000);
  const head = text.slice(0, 700);
  const fwd = /(?:^|\n)\s*\*?(?:From|Von|De|Da|Van)\s*:?\*?\s*[^\n]*?@([\w.-]+\.\w+)/i.exec(
    text,
  )?.[1];
  const host =
    [m.from.split('@').at(-1) ?? '', fwd ?? ''].find(h => h && shopOf(h).known) ||
    m.from.split('@').at(-1) ||
    '';
  const named = shopNamed(`${m.subject}\n${head}`);
  const sender = m.name
    ?.replace(/\s+(?:order|orders|customer|shop|store|team|uk|gmbh|ltd)\b.*$/i, '')
    .trim();
  const s =
    shopOf(host).known || !named
      ? (o =>
          !o.known && sender && squash(sender) === squash(o.name) ? { ...o, name: sender } : o)(
          shopOf(host),
        )
      : { name: named[0], own: named[2] };
  let kind = kindOf(m.subject);
  const lead = kindOf(head.split('\n').slice(0, 6).join(' '));
  if (
    kind === 'order' &&
    (lead === 'return' || lead === 'cancel') &&
    !/30 (?:days|tage|jours)/i.test(head)
  ) {
    kind = lead;
  }
  if (kind === 'other' && !SALE.test(m.subject) && lead !== 'other') {
    kind = lead;
  }
  const $ = m.html ? load(m.html) : null;
  const data = $ ? fromData($, m) : null;
  const base = {
    shop: s.name,
    own: s.own,
    ...(host && { host }),
    id:
      data?.id?.toUpperCase() ??
      orderId(m.subject) ??
      orderId(text) ??
      /(?:order|bestellung|commande|pedido) (?:no\.? )?#([A-Z]{0,4}\d{3,6})\b/i
        .exec(`${m.subject}\n${head}`)?.[1]
        .toUpperCase(),
    at: data?.at ?? m.date,
  };
  if (data?.kind) {
    kind = data.kind;
  }
  if (data && kind === 'other') {
    kind = 'order';
  }
  const layout = kind === 'other' ? [] : m.html ? fromLayout(m.html) : [];
  const plain = kind === 'other' || layout.length ? [] : fromText(text);
  const found = data?.lines?.length
    ? data.lines.map(l => {
        const same = layout.find(
          x => squash(x.name) === squash(l.name) || (!!l.code && l.code === x.code),
        );
        return {
          ...same,
          ...Object.fromEntries(Object.entries(l).filter(([, v]) => v !== undefined)),
        } as Line;
      })
    : layout.length
      ? layout
      : plain;
  const lines = found.filter(l => !notClothes(l.name)).map(l => tidy(l, s));
  const seen = moneyIn(text).filter(x => x.price > 2).length;
  return {
    ...base,
    kind,
    lines,
    how: data?.lines?.length ? 'data' : 'layout',
    thin:
      kind !== 'other' &&
      (found.length === 0 ||
        lines.some(l => !typeOf(l.name) || (!l.size && l.price === undefined))) &&
      (seen > 0 || kind !== 'order'),
  };
}
const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
const http = (u?: string) => !!u && /^(?:https?|cid):/i.test(u);
/** Lines as they go on: only things to wear, names in sentence case. */
export const clean = (lines: Line[], shop = '') => {
  const s = { name: shop, own: !!shopNamed(shop)?.[2] };
  return lines.filter(l => !notClothes(l.name)).map(l => tidy(l, s));
};
function tidy(l: Line, s: { name: string; own: boolean }): Line {
  const brand = l.brand ?? (s.own ? s.name : undefined);
  const known = !brand ? shopNamed(l.name) : undefined;
  const line = /^(ASOS (?:DESIGN|EDITION|LUXE|4505|WEEKEND COLLECTIVE))\b/i.exec(l.name)?.[1];
  const b = brand ?? line ?? (known?.[2] ? known[0] : undefined);
  let name = tidyName(l.name, b, s.name, l.colour);
  if (l.colour) {
    name = name.replace(
      new RegExp(`\\s+(?:in|-|–)\\s+${l.colour.replace(/[^\p{L}\d ]/gu, '.')}$`, 'i'),
      '',
    );
  }
  return {
    ...l,
    name,
    ...(b && { brand: b }),
    ...(http(l.image) ? {} : { image: undefined }),
    ...(http(l.url) ? {} : { url: undefined }),
    ...(l.currency && { currency: l.currency.toUpperCase().slice(0, 3) }),
  };
}

const answer = z.object({
  kind: z.enum(['order', 'return', 'cancel', 'other']),
  shop: z.string().max(60).nullable(),
  orderId: z.string().max(40).nullable(),
  date: z.string().max(20).nullable(),
  lines: z
    .array(
      z.object({
        name: z.string().max(200),
        brand: z.string().max(60).nullable(),
        colour: z.string().max(60).nullable(),
        size: z.string().max(20).nullable(),
        price: z.number().nullable(),
        currency: z.string().max(3).nullable(),
        code: z.string().max(40).nullable(),
        quantity: z.number().nullable(),
        wearable: z.boolean(),
        picture: z.number().nullable(),
      }),
    )
    .max(40),
});
export const HOW = `List what was bought. One line per product, in the order written. name: as written, without the size. price: the price paid for one piece, a number exactly as written. date: the purchase date as YYYY-MM-DD. quantity: how many. wearable: true for clothes, shoes, bags, belts, hats, scarves and gloves; false for everything else such as socks, tights and underwear, delivery, gift cards, cosmetics, jewellery and home goods. picture: the number in the [picture N] mark that belongs to the product. Leave out products that are only advertised. kind: return for a return or refund, cancel for a cancellation, other when nothing was bought.`;
export type Said = z.infer<typeof answer>;
/** Only what really stands in the text is kept from an answer. */
export function believe(
  a: Said,
  text: string,
  shop: { name: string; own: boolean },
  pics: string[] = [],
): Line[] {
  const flat = squash(text);
  const prices = new Set(moneyIn(text).map(m => m.price));
  const nums = new Set(
    [...text.matchAll(/\d+(?:[.,]\d{1,2})?/g)].map(m => +m[0].replace(',', '.')),
  );
  const has = (s: string | null) => !!s && flat.includes(squash(s));
  return a.lines
    .filter(
      l =>
        l.wearable &&
        !notClothes(l.name) &&
        (has(l.name) ||
          l.name
            .split(/\s+/)
            .filter(w => w.length > 2)
            .every(w => has(w))),
    )
    .map(l =>
      tidy(
        {
          name: l.name,
          qty: Math.max(1, Math.min(20, Math.round(l.quantity ?? 1))),
          ...(has(l.brand) && { brand: l.brand! }),
          ...(has(l.colour) && { colour: tidyColour(l.colour!) }),
          ...(has(l.size) && { size: tidySize(l.size!) }),
          ...(l.price &&
            (prices.has(l.price) || nums.has(l.price)) && {
              price: l.price,
              ...(l.currency && { currency: l.currency }),
            }),
          ...(has(l.code) && { code: l.code! }),
          ...(l.picture && pics[l.picture - 1] && { image: pics[l.picture - 1] }),
        },
        shop,
      ),
    );
}
/** The message as a model gets it, with a number in the place of each picture. */
export function forModel(m: Message): { text: string; pics: string[] } {
  const pics: string[] = [];
  let text = m.text;
  if (m.html) {
    const $ = load(m.html);
    $('img').each((_, e) => {
      const s = ($(e).attr('src') ?? '').replaceAll('&amp;', '&');
      if (s.startsWith('cid:') || looksLikePicture(s)) {
        pics.push(s);
        $(e).replaceWith(`\n[picture ${pics.length}] ${$(e).attr('alt') ?? ''}\n`);
      }
    });
    text = pageText($.html().replace(/<\/?(?:header|footer|nav)\b[^>]*>/gi, '<div>'), 40_000);
  }
  return { text, pics };
}
/** Rules first, a model only for messages the rules could not read well. */
export async function understand(r: Dresser, m: Message): Promise<Order> {
  const o = await apart('order', m);
  if (o.kind === 'other' || !o.thin || !hasAI()) {
    return o;
  }
  const { text, pics } = await apart('letter', m);
  try {
    const a = await ask(r, {
      what: 'mail',
      system: `Read an email from a shop. ${HOW}`,
      text: `Subject: ${quoted('subject', m.subject)}\n${quoted('email', text)}`,
      schema: answer,
    });
    const lines = believe(a, `${m.subject}\n${text}`, { name: o.shop, own: o.own }, pics);
    const id =
      a.orderId && squash(text + m.subject).includes(squash(a.orderId))
        ? a.orderId.toUpperCase()
        : o.id;
    return {
      ...o,
      kind:
        o.kind === 'order'
          ? a.kind === 'other' && !o.lines.length
            ? 'other'
            : a.kind === 'other'
              ? 'order'
              : a.kind
          : o.kind,
      id,
      lines: lines.length >= o.lines.length ? lines : o.lines,
      how: 'ai',
      thin: false,
    };
  } catch (e) {
    if (e instanceof Fail && e.code !== 'ai_down') {
      return o;
    }
    throw e;
  }
}
/** Asks a model about receipts: pictures, PDF pages or text. */
export async function askReceipt(
  r: Dresser,
  q: { images?: Buffer[]; pdfs?: Buffer[]; text?: string },
): Promise<{ said: Said; lines: Line[]; at?: number }> {
  const said = await ask(r, {
    what: 'receipt',
    system: `Read a till receipt, invoice or order. Till names are often cut short: write name as printed when it cannot be made out, but expand obvious short forms ("OXF SHIRT" is "Oxford shirt"). ${HOW}`,
    text: q.text ? quoted('receipt', q.text.slice(0, 40_000)) : 'Read the receipt.',
    images: q.images,
    pdfs: q.pdfs,
    schema: answer,
  });
  const s = said.shop
    ? (shopNamed(said.shop) ?? ([said.shop, '', false] as const))
    : (['', '', false] as const);
  const shop = { name: s[0], own: s[2] };
  const lines = q.text
    ? believe(said, q.text, shop)
    : said.lines
        .filter(l => l.wearable && !notClothes(l.name))
        .map(l =>
          tidy(
            {
              name: l.name,
              qty: Math.max(1, Math.min(20, Math.round(l.quantity ?? 1))),
              ...(l.brand && { brand: l.brand }),
              ...(l.colour && { colour: tidyColour(l.colour) }),
              ...(l.size && { size: tidySize(l.size) }),
              ...(l.price && l.price > 0 && { price: l.price }),
              ...(l.currency && { currency: l.currency }),
              ...(l.code && { code: l.code }),
            },
            shop,
          ),
        );
  return { said, lines, at: said.date ? dateIn(said.date) : undefined };
}
/** The part of an item that an order line states. */
export function lineItem(
  l: Line,
  o: { shop: string; at?: number; currency: string; from: 'order' | 'receipt' },
): { item: Partial<Item>; unsure: string[] } {
  const d = describe(l.name, l.colour);
  const item: Partial<Item> = {
    ...d,
    name: l.name,
    ...(l.brand && { brand: l.brand }),
    ...(l.size && { size: l.size }),
    ...(l.price !== undefined && { price: l.price, currency: l.currency ?? o.currency }),
    ...(l.code && { code: l.code }),
    ...(o.shop && { store: o.shop }),
    ...(l.url && codeIn(l.url) && { url: l.url }),
    ...(o.at && { bought: o.at }),
    src: {},
  };
  const s = item.src!;
  for (const k of ['name', 'brand', 'size', 'price', 'code'] as const) {
    if (item[k] !== undefined) {
      s[k] = o.from;
    }
  }
  if (l.colour) {
    s.colour = o.from;
  } else if (item.colour) {
    s.colour = 'guess';
  }
  if (item.type) {
    s.type = 'guess';
  }
  const unsure = [
    ...(!item.type ? ['type'] : []),
    ...(!item.size && item.type !== 'bag' ? ['size'] : []),
    ...(!item.colour ? ['colour'] : []),
  ];
  return { item, unsure };
}
