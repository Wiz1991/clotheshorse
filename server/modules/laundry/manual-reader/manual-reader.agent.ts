// Reads the programmes out of a manual.
// A wrong figure can ruin clothes, so the manual is read twice on its own, both readings are compared, and every figure is looked up on the page it is said to come from.
import { defineAgent } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { apart } from '../../../core/isolate.ts';
import { Fail } from '../../../core/store.ts';
import type { Which } from '../machine.ts';
import { READING_RULES, whatIsSent } from './manual-reader.prompt.ts';
import { Reading } from './manual-reader.schema.ts';
import { settle } from './settle-readings.ts';

// Which pages of a manual are worth reading. A whole one has a hundred, and the programmes stand on a few.
const WORDS =
  /cottons?\b|baumwolle|coton|katoen|cotone|algod|easy.?care|pflegeleicht|synth[eé]ti|sintetic|delicat|fein|wool|wolle|laine|\blana\b|silk|seide|soie|seta|mixed|\bmix\b|quick|express|rapid|eco\b|sport|jeans|shirts|hemden|dark|cupboard dry|iron dry|extra dry|schranktrocken|bügeltrocken|extratrocken|prêt à (?:ranger|repasser)|asciutto|kastdroog|strijkdroog/gi;
const LANG: Record<string, RegExp> = {
  en: /\b(the|and|with|for|your|of|is|laundry)\b/gi,
  de: /\b(und|der|die|das|mit|für|wäsche|nicht)\b/gi,
  fr: /\b(les|des|et|avec|pour|linge|une|dans)\b/gi,
  es: /\b(los|las|con|para|ropa|una|del)\b/gi,
  it: /\b(gli|con|per|della|bucato|sono|una)\b/gi,
  nl: /\b(het|een|met|voor|wasgoed|niet|van)\b/gi,
};
const langOf = (t: string) => {
  const n = Object.entries(LANG)
    .map(([k, re]) => [k, (t.match(re) ?? []).length] as const)
    .sort((a, b) => b[1] - a[1])[0];
  return n[1] >= 6 ? n[0] : '';
};
const figures = (t: string) => {
  const c = (re: RegExp, most: number) => Math.min(most, (t.match(re) ?? []).length);
  return (
    c(/\b(?:20|30|40|60|90|95)\s?°/g, 10) +
    c(/\d(?:[.,]\d)?\s?kg\b/gi, 8) * 1.5 +
    c(/\b\d{3,4}\s?(?:rpm|r\.p\.m|min-1|min⁻¹|u\/min|tr\/min|giri|t\/min)/gi, 8) * 1.5 +
    Math.min(10, new Set((t.match(WORDS) ?? []).map(w => w.toLowerCase())).size)
  );
};
/** The pages worth reading: programme tables first, then the drawer and how to prepare laundry. Counted from 1. Empty when the PDF holds pictures of pages instead of words. */
export function pagesFor(texts: string[], most = 18): number[] {
  if (texts.join('').length < texts.length * 80) {
    return [];
  }
  const langs = texts.map(langOf);
  const count = (l: string) => langs.filter(x => x === l).length;
  const lang =
    count('en') >= Math.min(6, texts.length / 4)
      ? 'en'
      : Object.keys(LANG).sort((a, b) => count(b) - count(a))[0];
  // a table has few ordinary words, so a page without a language belongs to its neighbours
  const mine = texts.map((_, i) => {
    for (let d = 0; d < 4; d++) {
      for (const k of [i - d, i + d]) {
        if (langs[k]) {
          return langs[k] === lang;
        }
      }
    }
    return true;
  });
  const score = texts.map((t, i) => (mine[i] ? figures(t) : 0));
  const top = Math.max(...score);
  const pick = new Set<number>();
  if (top < 8) {
    return [];
  }
  const best = [...score.keys()].sort((a, b) => score[b] - score[a]);
  for (const i of best) {
    if (pick.size >= most - 5 || score[i] < Math.max(8, top * 0.35)) {
      break;
    }
    pick.add(i);
  }
  for (const i of [...pick]) {
    for (const k of [i - 1, i + 1]) {
      if (pick.size < most - 4 && score[k] >= 6) {
        pick.add(k);
      }
    }
  }
  const TROUBLE =
    /troubleshoot|\bfaults?\b|störung|cause\/remedy|index\b|guasti|pannes?\b|averías/i;
  const also = (re: RegExp, n: number, least = 2) =>
    texts
      .map(
        (t, i) =>
          [
            i,
            mine[i] && !TROUBLE.test(t)
              ? new Set((t.match(re) ?? []).map(x => x.toLowerCase())).size +
                (t.match(re) ?? []).length / 20
              : 0,
          ] as const,
      )
      .filter(x => x[1] >= least)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .forEach(([i]) => pick.size < most && pick.add(i));
  also(
    /compartment (?:[iv]+|[1-3]|[a-c])\b|main wash|pre-?wash|detergent (?:drawer|dispenser|compartment)|dispenser drawer|einspülkammer|waschmittelschublade|bac à (?:produits|lessive)|cassetto|cubeta/gi,
    3,
  );
  also(/spin speed|temperatures?\b|drehzahl|temperatur\b|essorage|centrifuga|centrifugado/gi, 2);
  also(
    /cupboard dry|iron dry|extra dry|tumble dry(?:ing)?|drying (?:programme|time|load)|schranktrocken|bügeltrocken|trockenprogramm|séchage|prêt à (?:ranger|repasser)|asciugatura|secado\b|kastdroog|droogprogramma/gi,
    3,
  );
  also(
    /inside out|zips?\b|zipper|laundry (?:net|bag)|care label|sort (?:the |your )?laundry|auf links|reißverschl|wäschenetz|à l.envers|fermetures/gi,
    2,
  );
  return [...pick].sort((a, b) => a - b).map(i => i + 1);
}

const MB = 1024 * 1024;

interface Source {
  pdf?: Buffer;
  photos?: Buffer[];
  brand: string;
  model: string;
  of?: Which;
}
interface OneReading extends Source {
  /** The pages of the manual that are in the file, when it is not all of them. */
  pages?: number[];
  isSecond: boolean;
}
const manualReader = defineAgent({
  name: 'read-manual',
  job: 'think',
  effort: ({ isSecond }: OneReading) => (isSecond ? 'medium' : 'high'),
  maxTokens: 16_000,
  instructions: READING_RULES,
  prompt: source => ({
    text: whatIsSent(source),
    ...(source.pdf ? { pdfs: [source.pdf] } : { images: source.photos }),
  }),
  output: Reading,
  mostSteps: 2,
});

/** The whole reading: pages picked, read twice, compared. */
export async function readManual(r: Dresser, src: Source, step: (t: string) => void) {
  let texts: string[] | undefined;
  let pages: number[] | undefined;
  let pdf = src.pdf;
  if (pdf) {
    texts = await apart('pages', new Uint8Array(pdf));
    const pick = pagesFor(texts);
    const n = texts.length;
    if (pick.length) {
      pages = pick;
      pdf = Buffer.from(await apart('cut', new Uint8Array(pdf), pick));
      if (pdf.length > 20 * MB) {
        throw new Fail(413, 'too_big', 'This manual is too big to read');
      }
    } else {
      if (n > 90 || pdf.length > 20 * MB) {
        pages = Array.from({ length: Math.min(n, 60) }, (_, i) => i + 1);
        pdf = Buffer.from(await apart('cut', new Uint8Array(pdf), pages));
        if (pdf.length > 20 * MB) {
          throw new Fail(413, 'too_big', 'This manual is too big to read');
        }
      }
      if (texts.join('').length < n * 80) {
        texts = undefined;
      }
    }
    step(pages ? `Reading ${pages.length} pages` : 'Reading');
  }
  const [a, b] = await Promise.all(
    [false, true].map(isSecond => manualReader.run(r, { ...src, pdf, pages, isSecond })),
  );
  const got = settle(a, b, texts);
  if (!got.programmes.some(p => p.use === (src.of === 'dryer' ? 'dry' : 'wash'))) {
    throw new Fail(422, 'no_programmes', 'No programmes found in this manual');
  }
  return { ...got, count: texts?.length ?? src.photos?.length };
}
