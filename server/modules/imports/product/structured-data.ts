// The schema.org data in a page, whichever way it was written.
import type { CheerioAPI } from 'cheerio';
import { listOf, type PageNode } from './page-values.ts';

const DEEPEST = 6;
const MOST_NODES = 2000;
const FIELDS_WITH_NODES = ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemReviewed', 'about'];

/** Every JSON-LD node on a page. */
export function jsonLd($: CheerioAPI): PageNode[] {
  const nodes: PageNode[] = [];
  const collect = (value: any, depth = 0) => {
    if (depth > DEEPEST || !value || typeof value !== 'object' || nodes.length > MOST_NODES) {
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(one => collect(one, depth));
      return;
    }
    if (value['@type']) {
      nodes.push(value);
    }
    for (const field of FIELDS_WITH_NODES) {
      collect(value[field], depth + 1);
    }
  };
  $('script[type*="ld+json"]').each((_, script) => {
    const text = withoutWrapping($(script).text());
    try {
      collect(JSON.parse(text));
    } catch {
      try {
        collect(JSON.parse(withoutTrailingCommas(text)));
      } catch {
        /* broken data is treated as missing */
      }
    }
  });
  return nodes;
}

/** Shops leave comments, stray control characters and trailing semicolons in there. */
const withoutWrapping = (text: string) =>
  text
    .replace(/^\s*(?:<!--|\/\*.*?\*\/|\/\/\s*<!\[CDATA\[)/s, '')
    .replace(/(?:-->|\/\/\s*\]\]>|;)\s*$/, '')
    .replace(/[\u0000-\u001f]+/g, ' ');
const withoutTrailingCommas = (text: string) => text.replace(/,\s*([}\]])/g, '$1');

type Element = Parameters<CheerioAPI>[0];

/** Microdata (itemscope, itemprop) turned into the same shape as JSON-LD. */
export function microdata($: CheerioAPI): PageNode[] {
  const valueOf = (property: Element) =>
    $(property).is('[itemscope]')
      ? readScope(property)
      : ($(property).attr('content') ??
        $(property).attr('href') ??
        $(property).attr('src') ??
        $(property).attr('datetime') ??
        $(property).text().trim());
  const readScope = (scope: Element): PageNode => {
    const type = ($(scope).attr('itemtype') ?? '').split(/\s+/)[0].replace(/^.*[/#]/, '');
    const node: PageNode = { '@type': type };
    $(scope)
      .find('[itemprop]')
      .each((_, property) => {
        const isOfInnerScope = $(property).parents('[itemscope]').get(0) !== scope;
        if (isOfInnerScope) {
          return;
        }
        const names = $(property).attr('itemprop')!.split(/\s+/);
        const value = valueOf(property);
        for (const name of names) {
          node[name] = node[name] === undefined ? value : [...listOf(node[name]), value];
        }
      });
    return node;
  };
  return $('[itemscope][itemtype*="schema.org"]')
    .toArray()
    .filter(scope => !$(scope).is('[itemprop]'))
    .map(readScope);
}
