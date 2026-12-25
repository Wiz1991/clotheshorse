type Entry<Kind> = readonly [Kind, RegExp | undefined];

/** The entry whose words stand first in the text, or end last. Of two at the same place, the longer one. */
export function bestMatch<Kind>(entries: Entry<Kind>[], text: string, from: 'first' | 'last') {
  let best: { kind: Kind; place: number; length: number } | undefined;
  for (const [kind, words] of entries) {
    for (const match of words ? text.matchAll(words) : []) {
      const { length } = match[0];
      const place = from === 'first' ? -match.index : match.index + length;
      if (!best || place > best.place || (place === best.place && length > best.length)) {
        best = { kind, place, length };
      }
    }
  }
  return best?.kind ?? null;
}
