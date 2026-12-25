// One label on several photos, as the built-in reader sees it: the fibres may be on one, the washing on another and the brand on a third.
import type { LabelFacts } from './label-text.ts';

/** The first page that has a fact gives it. Null when there is no page. */
export function joinPages(pages: LabelFacts[]): LabelFacts | null {
  if (pages.length < 2) {
    return pages[0] ?? null;
  }
  const fibres =
    pages.find(page => page.parts[0]?.whole) ?? pages.find(page => page.parts.length) ?? pages[0];
  const withCare = pages.filter(page => page.care);
  // the one that left the least open
  const care = withCare.toSorted((a, b) => a.missing.length - b.missing.length)[0];
  const size = pages.find(page => page.size && page.sizeSure) ?? pages.find(page => page.size);
  const first = <Key extends 'code' | 'brand' | 'origin'>(key: Key) =>
    pages.find(page => page[key])?.[key];
  const [code, brand, origin] = [first('code'), first('brand'), first('origin')];
  return {
    parts: fibres.parts,
    ...(fibres.doubt && { doubt: true }),
    ...(care && { care: care.care }),
    missing: care?.missing ?? [],
    careRules: [...new Set(pages.flatMap(page => page.careRules))],
    ...(size && { size: size.size, sizeSure: size.sizeSure }),
    ...(code && { code }),
    ...(brand && { brand }),
    ...(origin && { origin }),
    text: pages
      .map(page => page.text)
      .join('\n')
      .slice(0, 4000),
  };
}
