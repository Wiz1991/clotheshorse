// What the web address of a product says, and how it is kept.
import { webUrl } from '../../../core/safe-fetch.ts';
import { shopOf } from './shops.ts';

const INDITEX = ['Zara', 'Massimo Dutti', 'Pull&Bear', 'Bershka', 'Stradivarius'];
/** Shapes of codes that are the same in every shop. */
const CODES = [
  /(?:productpage\.|-|_)(\d{10})(?:\.html|\/|$)/,
  /\/(\d{10})(?:\/|$)/,
  /\/([A-Z]{2}\d{4}-\d{3}|\d{6}-\d{3})(?:\/|$)/,
  /\/prd\/(\d{6,10})/,
];

/** The product code a shop puts in its web addresses, written the way its labels write it. */
export function codeIn(address: string): string | undefined {
  if (!URL.canParse(address)) {
    return;
  }
  const { pathname, hostname } = new URL(address);
  const shop = shopOf(hostname).name;
  // the digit in front is not on the label: 0 for clothes, 1 for shoes and bags
  const inditex = /-p\d?(\d{4})(\d{3})\.html/.exec(pathname);
  if (inditex && INDITEX.includes(shop)) {
    return `${inditex[1]}/${inditex[2]}`;
  }
  const uniqlo = /\/E?(\d{6})(?:-\d{3})?(?:\/|$)/.exec(pathname);
  if (uniqlo && shop === 'Uniqlo') {
    return uniqlo[1];
  }
  for (const pattern of CODES) {
    const match = pattern.exec(pathname);
    if (match) {
      return match[1];
    }
  }
  const adidas = /\/([A-Z]{2}\d{4})\.html/.exec(pathname);
  return adidas && shop === 'Adidas' ? adidas[1] : undefined;
}

const TRACKING =
  /^(?:utm_.*|gclid|gbraid|wbraid|fbclid|msclkid|dclid|ttclid|igshid|mc_[ce]id|_ga|_gl|cmpid|cm_mmc|ref|ref_|referrer|affid|aff_.*|awc|irclickid|clickref|ranmid|raneaid|ransiteid|srsltid|yclid|_kx|_hs.*|trk.*)$/i;

/** Drops what only serves tracking, keeps what picks the colour or size. */
export function tidyUrl(address: string): string {
  const url = webUrl(address);
  for (const field of [...url.searchParams.keys()]) {
    if (TRACKING.test(field)) {
      url.searchParams.delete(field);
    }
  }
  url.username = '';
  url.password = '';
  return url.href;
}

export const isWebAddress = (text: string) => /^https?:\/\//i.test(text);
