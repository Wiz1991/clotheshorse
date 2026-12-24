// Gets the PDF behind an address, and says whether it is the manual of this model.
import { load } from 'cheerio';
import { safeFetch } from '../../../core/safe-fetch.ts';
import { Fail } from '../../../core/store.ts';

const BIG = 60 * 1024 * 1024;
const flat = (s: string) =>
  s
    .toUpperCase()
    .normalize('NFKD')
    .replace(/[^A-Z0-9]/g, '');
const isPdf = (b: Buffer) => b.subarray(0, 1024).includes('%PDF-');
/** Fetches a manual. From an ordinary page it follows the link to the PDF. */
export async function fetchManual(
  url: string,
  model: string,
): Promise<{ pdf: Buffer; url: string }> {
  const o = { max: BIG, timeout: 60_000, accept: 'application/pdf,text/html;q=0.9,*/*;q=0.5' };
  const first = await safeFetch(url, o);
  if (first.status >= 400) {
    throw new Fail(502, 'gone', 'That manual is not there any more');
  }
  if (isPdf(first.body)) {
    return { pdf: first.body, url: first.url };
  }
  if (!/html/i.test(first.type)) {
    throw new Fail(415, 'no_pdf', 'That address is not a PDF');
  }
  const $ = load(first.body.toString('utf8'));
  const want = flat(model).slice(0, 6);
  const found: { url: string; score: number }[] = [];
  $('a[href]').each((_, e) => {
    const href = $(e).attr('href')!;
    const text = `${$(e).text()} ${$(e).attr('title') ?? ''} ${href}`;
    let u: URL;
    try {
      u = new URL(href, first.url);
    } catch {
      return;
    }
    if (!/^https?:$/.test(u.protocol) || !/\.pdf(?:$|[?#])|\/pdf\/|format=pdf/i.test(u.href)) {
      return;
    }
    found.push({
      url: u.href,
      score:
        (/manual|instruction|user guide|bedienung|gebrauch|notice|mode d.emploi|istruzioni|handleiding|instrucciones/i.test(
          text,
        )
          ? 3
          : 0) +
        (want && flat(text).includes(want) ? 2 : 0) +
        (/english|\ben\b|en[-_]gb/i.test(text) ? 1 : 0) -
        (/energy|label|install|quick|spare|declaration|warranty|fiche|datasheet/i.test(text)
          ? 4
          : 0),
    });
  });
  for (const f of found
    .filter(f => f.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)) {
    try {
      const x = await safeFetch(f.url, o);
      if (x.status < 400 && isPdf(x.body)) {
        return { pdf: x.body, url: x.url };
      }
    } catch {
      /* the next one */
    }
  }
  throw new Fail(415, 'no_pdf', 'No PDF on that page');
}
/** Whether a manual is for this model: the number itself, or its first characters when versions differ only at the end. */
export function names(pages: string[], model: string): 'yes' | 'family' | 'no' | 'unknown' {
  const all = flat(pages.join(' '));
  const m = flat(model.split('/')[0]);
  if (all.length < 400) {
    return 'unknown';
  }
  if (m.length > 2 && all.includes(m)) {
    return 'yes';
  }
  // makers print families: WX840.. or WX8 with dots for the letters that change
  for (let n = m.length - 1; n >= Math.max(5, Math.ceil(m.length * 0.6)); n--) {
    if (all.includes(m.slice(0, n))) {
      return 'family';
    }
  }
  return 'no';
}
