// Answers from the manual of a machine: the few pages that speak about a question, so that nobody has to send the whole manual to a model.
import type { Dresser } from '../../core/context.ts';
import { apart } from '../../core/isolate.ts';
import { Each } from '../../core/user.ts';
import { machine, manualFile, type Which } from './machine.ts';

export interface ManualPage {
  page: number;
  text: string;
}
export type ManualAnswer =
  | { pages: ManualPage[] }
  /** none: no manual on file. pictures: a scan without words. nothing: no page speaks about it. */
  | { missing: 'none' | 'pictures' | 'nothing' };

const PAGES_GIVEN = 3;
const CHARACTERS_PER_PAGE = 3500;
/** Below this a page has a picture and a page number on it. */
const FEWEST_CHARACTERS = 80;
const FILLER = new Set(
  'the and for with what when how does this that from into can why who are was not you your should would could machine washing washer dryer manual mean means says say there have has will its use using'.split(
    ' ',
  ),
);

const wordsOf = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
/** "filters" and "cleaning" meet "filter" and "clean". */
const stemOf = (word: string) => (word.length > 4 ? word.replace(/(?:ing|es|s|ed)$/, '') : word);
/** Error codes such as E18 or F21 are short but say everything. */
const isTelling = (word: string) =>
  !FILLER.has(word) && (word.length > 2 || /^(?=.*\d)[a-z\d]+$/.test(word));

/** The pages that hold the most of the words, best first. Rare words count more: "E18" stands on one page, "water" on thirty. */
export function findPages(texts: string[], question: string): ManualPage[] {
  const wanted = [...new Set(wordsOf(question).filter(isTelling).map(stemOf))];
  const pages = texts.map((text, index) => ({
    page: index + 1,
    text,
    stems: wordsOf(text).map(stemOf),
  }));
  const weights = new Map(
    wanted.map(stem => {
      const holding = pages.filter(page => page.stems.includes(stem)).length;
      return [stem, holding ? Math.log(1 + pages.length / holding) : 0];
    }),
  );
  const scoreOf = (stems: string[]) =>
    wanted.reduce((sum, stem) => {
      const times = stems.filter(found => found === stem).length;
      return sum + (times / (times + 1.5)) * weights.get(stem)!;
    }, 0);

  return pages
    .map(page => ({ ...page, score: scoreOf(page.stems) }))
    .filter(page => page.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, PAGES_GIVEN)
    .map(({ page, text }) => ({
      page,
      text: text.replace(/[ \t]+/g, ' ').slice(0, CHARACTERS_PER_PAGE),
    }));
}

/** The words of the manual that was opened last, for each person. Reading a PDF takes about a second. */
const opened = new Each<{ key: string; texts: string[] } | null>(() => null);

async function readTexts(r: Dresser, which: Which): Promise<string[] | null> {
  const manual = machine(r, which)?.manual;
  if (!manual?.file) {
    return null;
  }
  const key = `${which}-${manual.at}`;
  if (opened.v?.key !== key) {
    const pdf = await r.media.files.get(manualFile(r, which));
    if (!pdf) {
      return null;
    }
    opened.v = { key, texts: await apart('pages', new Uint8Array(pdf)) };
  }
  return opened.v.texts;
}

export async function askManual(
  r: Dresser,
  question: string,
  which: Which = 'machine',
): Promise<ManualAnswer> {
  const texts = await readTexts(r, which);
  if (!texts) {
    return { missing: 'none' };
  }
  if (texts.join('').length < texts.length * FEWEST_CHARACTERS) {
    return { missing: 'pictures' };
  }
  const pages = findPages(texts, question);
  return pages.length ? { pages } : { missing: 'nothing' };
}
