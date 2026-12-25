// Which colour a word means, and a likely shade for it.

import { cap } from '../../../shared/logic.ts';
import { POLISH_COLOURS } from './polish-words.ts';

const LIGHT_OR_DARK =
  '(?:(?:dark|light|pale|deep|mid|washed|dunkel|hell|mittel|bright|ciemn[oyae]|jasn[oyae])[ -]?)?';

/** Common shop colours. The longest name found wins; light and dark words shift it. */
const COLOURS: [string, RegExp][] = (
  [
    [
      '#f3f2ee',
      /off-?white|ecru|écru|cream|creme|crème|ivory|natural white|chalk|bone|wollweiß|blanc cassé|crudo/i,
    ],
    ['#f7f8fa', /white|weiß|weiss|\bblanc(?:he)?\b|blanco|bianco|optic/i],
    ['#1c1d21', /black|schwarz|\bnoir(?:e)?\b|negro|nero|onyx|\bjet\b/i],
    ['#3b3d42', /charcoal|anthraci?te|anthrazit|antracita|graphite/i],
    ['#8d9096', /gr[ae]y|grau|\bgris(?:e)?\b|grigio|silver|melange|marl|heather/i],
    ['#26304f', /navy|marine|midnight|marino|dunkelblau|\bink\b/i],
    ['#2b3f66', /indigo|dark wash|raw denim|\brinse/i],
    [
      '#a9c0dc',
      /(?:light|sky|baby|pale|powder|ice) blue|hellblau|bleu (?:clair|ciel)|celeste|azzurro/i,
    ],
    ['#5f7fa8', /denim|mid ?blue|medium wash|stone ?wash|light wash/i],
    ['#2f56a6', /blue|blau|\bbleu(?:e)?\b|azul|\bblu\b|cobalt|royal/i],
    ['#2d4a4a', /teal|petrol|pétrole/i],
    ['#5fb0b7', /turquoise|aqua|türkis/i],
    ['#5b6247', /olive|khaki|moss|kaki|military|\barmy\b/i],
    ['#2f4a3b', /forest|bottle green|dark green|pine|dunkelgrün|hunter/i],
    ['#9caf94', /sage|salbei|mint|pistachio/i],
    ['#3f7a52', /green|grün|\bvert(?:e)?\b|verde/i],
    ['#6d2430', /burgundy|bordeaux|maroon|wine|oxblood|burdeos|granate/i],
    ['#b5382c', /\bred\b|\brot\b|rouge|\brojo\b|rosso|scarlet|cherry/i],
    ['#b8573a', /rust|terracotta|brick|copper/i],
    ['#d9762f', /orange|naranja|arancione|apricot/i],
    ['#d9b23c', /mustard|yellow|gelb|jaune|amarillo|giallo|ochre|gold|senf/i],
    ['#e7b9c0', /pink|\brosa\b|\brose\b|blush|fuchsia/i],
    ['#7a5a8c', /purple|lila|violet|aubergine|plum|lavender|mauve|morado|viola/i],
    ['#d6cbb6', /oatmeal|oat\b|sand\b|beige|stone|nude|taupe|natural|cream|biscuit|greige|arena/i],
    ['#b98d5a', /camel|\btan\b|tobacco|cognac|caramel|toffee/i],
    ['#5a3f2d', /brown|braun|\bmarron\b|marrón|marrone|chocolate|espresso|mocha|coffee|walnut/i],
    ...POLISH_COLOURS,
  ] as [string, RegExp][]
).map(([hex, words]) => [hex, new RegExp(`(?<!\\p{L})${LIGHT_OR_DARK}(?:${words.source})`, 'iu')]);

/** Colours without a lighter or darker one of their own in the list. */
const SHIFTED_BY_WORDS = [
  '#8d9096',
  '#2f56a6',
  '#3f7a52',
  '#5a3f2d',
  '#b5382c',
  '#d6cbb6',
  '#5b6247',
  '#5f7fa8',
];

/** Towards white by a positive share, towards black by a negative one. */
const shiftShade = (hex: string, share: number) =>
  '#' +
  [1, 3, 5]
    .map(start => {
      const value = parseInt(hex.slice(start, start + 2), 16);
      const shifted = share > 0 ? value + (255 - value) * share : value * (1 + share);
      return Math.round(shifted).toString(16).padStart(2, '0');
    })
    .join('');

/** A likely shade for a colour name, only used until a picture gives the real one. */
export function hexOf(colour: string): string | null {
  const hex = namedShade(colour);
  if (!hex || !SHIFTED_BY_WORDS.includes(hex)) {
    return hex;
  }
  if (/dark|deep|dunkel|foncé|oscuro|scuro|ciemn/i.test(colour)) {
    return shiftShade(hex, -0.42);
  }
  if (/light|pale|hell|clair|claro|chiaro|washed|jasn/i.test(colour)) {
    return shiftShade(hex, 0.4);
  }
  return hex;
}

/** The colour named first, unless a longer name overlaps it or follows right after it. */
function namedShade(colour: string): string | null {
  const matches = COLOURS.flatMap(([hex, words]) => {
    const match = words.exec(colour);
    return match ? [{ hex, start: match.index, length: match[0].length }] : [];
  }).sort((a, b) => a.start - b.start || b.length - a.length);
  if (!matches.length) {
    return null;
  }
  const [first] = matches;
  const longer = matches.find(
    match => match.length > first.length && match.start <= first.start + first.length + 1,
  );
  return (longer ?? first).hex;
}

const NOT_A_COLOUR_IN_A_NAME = /natural|stone ?wash|\bnude|denim|mint cond/i;

/** A colour written inside a product name ("Slim jeans in dark blue"). */
export function colourIn(name: string): string | null {
  const [longest] = COLOURS.flatMap(([, words]) => {
    const match = new RegExp(`${words.source}(?:\\s+marl)?`, 'iu').exec(name);
    return match && !NOT_A_COLOUR_IN_A_NAME.test(match[0]) ? [match[0]] : [];
  }).sort((a, b) => b.length - a.length);
  return longest ? cap(longest.trim().toLowerCase()) : null;
}
