// QR codes on care labels are often product links that carry the barcode number inside (GS1 Digital Link): https://id.brand.com/01/<number>/10/<batch>.
import { validEan } from './codes.ts';

export interface ProductLink {
  /** the barcode number, as it is under the bars: 13 digits where there are leading zeros to drop */
  ean: string;
  /** the website of the brand, "lee.com". Not there for links of the standard itself, which say nothing about the brand. */
  site?: string;
  /** number of the production run. It is often printed on the label too, and is not the style number. */
  batch?: string;
  url: string;
}

/** Two-part endings such as co.uk, where the name is one step further to the left. */
const LONG_ENDING = /^(?:com?|org|net)\.[a-z]{2}$/;
function siteOf(hostname: string): string | undefined {
  const words = hostname.toLowerCase().split('.');
  const ending = LONG_ENDING.test(words.slice(-2).join('.')) ? 2 : 1;
  const site = words.slice(-ending - 1).join('.');
  return site === 'gs1.org' ? undefined : site;
}

/** Null when it is any other link, or no link at all. */
export function productLinkIn(text: string): ProductLink | null {
  const address = /https?:\/\/[^\s<>"']+/i.exec(text)?.[0];
  if (!address || !URL.canParse(address)) {
    return null;
  }
  const url = new URL(address);
  const number = /\/(?:01|gtin)\/(\d{8}|\d{12,14})(?=\/|$)/i.exec(url.pathname)?.[1];
  if (!number || !validEan(number)) {
    return null;
  }
  const site = siteOf(url.hostname);
  const batch = /\/10\/([^/]+)/.exec(url.pathname)?.[1];
  return {
    ean: number.replace(/^0(?=\d{13}$)/, ''),
    ...(site && { site }),
    ...(batch && { batch }),
    url: address,
  };
}
