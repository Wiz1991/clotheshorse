// Product codes as they stand on tags and labels: what kind each one is, whose it is, and the page it may lead to.
import { validEan } from '../capture/codes.ts';
import { shopNamed } from './product/shops.ts';

export type Code = {
  kind: 'uniqlo' | 'zara' | 'hm' | 'nike' | 'adidas' | 'ean';
  code: string;
  shop?: string;
  domains?: string[] /** pages to try before paying for a search */;
  urls: string[];
};
const LANG: Record<string, [uniqlo: string, hm: string]> = {
  GB: ['uk/en', 'en_gb'],
  IE: ['eu-ie/en', 'en_ie'],
  US: ['us/en', 'en_us'],
  CA: ['ca/en', 'en_ca'],
  AU: ['au/en', 'en_au'],
  DE: ['de/de', 'de_de'],
  AT: ['eu-at/de', 'de_at'],
  FR: ['fr/fr', 'fr_fr'],
  ES: ['es/es', 'es_es'],
  IT: ['it/it', 'it_it'],
  NL: ['nl/en', 'nl_nl'],
  BE: ['be/en', 'en_be'],
  SE: ['se/en', 'sv_se'],
  DK: ['dk/en', 'da_dk'],
  PL: ['pl/en', 'pl_pl'],
};
/** What kind of code a tag shows, or null when it is just words. */
export function codeOf(text: string, country = 'GB'): Code | null {
  const whole = exact(text, country);
  if (whole || text.length > 90) {
    return whole;
  }
  // "Uniqlo 450531 navy": a code among a few words. A code of one shop's shape next to another shop's name belongs to the shop that was named.
  const token =
    /(?<![\d/-])(?:\d{4}\/\d{3}(?:\/\d{3})?|E?\d{6}(?:-\d{3})?|\d{10}|\d{7,8}|\d{12,14}|[A-Z]{2}\d{4}-?\d{3})(?![\d/-])/i.exec(
      text,
    )?.[0];
  const c = token ? exact(token, country) : null;
  const s = shopNamed(text);
  if (!c) {
    return null;
  }
  return !s ||
    !c.shop ||
    s.name === c.shop ||
    c.domains?.some(d => new RegExp(`^(?:${s.hosts})\\.`).test(d))
    ? { ...c, ...(s && { shop: s.name }), ...(s && c.shop && s.name !== c.shop && { urls: [] }) }
    : { kind: c.kind, code: c.code, shop: s.name, urls: [] };
}
function exact(text: string, country: string): Code | null {
  const t = text
    .trim()
    .toUpperCase()
    .replace(
      /^(?:ART(?:ICLE|IKEL)?|REF(?:ERENCE)?|STYLE|CODE|EAN|NO|NR)[.:\s#]*(?:NO|NR)?[.:\s#]*/,
      '',
    );
  const bare = t.replace(/[\s-]/g, '');
  const [uq, hm] = LANG[country] ?? LANG.GB;
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})\s?\/\s?(\d{3})(?:\s?\/\s?(\d{3}))?(?:\s?\/\s?\d{2})?$/.exec(t))) {
    return {
      kind: 'zara',
      code: [m[1], m[2], m[3]].filter(Boolean).join('/'),
      shop: 'Zara',
      domains: [
        'zara.com',
        'massimodutti.com',
        'pullandbear.com',
        'bershka.com',
        'stradivarius.com',
      ],
      urls: [],
    };
  }
  if (/^[A-Z]{2}\d{4}-?\s?\d{3}$/.test(t)) {
    const c = bare.slice(0, 6) + '-' + bare.slice(6);
    return { kind: 'nike', code: c, shop: 'Nike', domains: ['nike.com'], urls: [] };
  }
  if (/^\d{6}-\d{3}$/.test(t)) {
    return { kind: 'nike', code: t, shop: 'Nike', urls: [] };
  }
  if ((m = /^(?:\d{2,3}[- ])?E?(\d{6})(?:-\d{3})?$/.exec(t))) {
    return {
      kind: 'uniqlo',
      code: m[1],
      shop: 'Uniqlo',
      domains: ['uniqlo.com'],
      urls: [`https://www.uniqlo.com/${uq}/products/E${m[1]}-000/00`],
    };
  }
  if (validEan(bare)) {
    return { kind: 'ean', code: bare, urls: [] };
  }
  if (/^\d{7}(?:\d{3})?$/.test(bare)) {
    return {
      kind: 'hm',
      code: bare,
      shop: 'H&M',
      domains: ['hm.com', 'arket.com', 'cos.com', 'weekday.com', 'stories.com', 'monki.com'],
      urls: bare.length === 10 ? [`https://www2.hm.com/${hm}/productpage.${bare}.html`] : [],
    };
  }
  if (/^[A-Z]{2}\d{4}$/.test(bare)) {
    return {
      kind: 'adidas',
      code: bare,
      shop: 'Adidas',
      domains: ['adidas.com', 'adidas.co.uk', 'adidas.de'],
      urls: [],
    };
  }
  return null;
}
