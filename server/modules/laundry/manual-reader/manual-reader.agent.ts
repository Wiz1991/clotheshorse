// Reads the programmes out of a manual.
// A wrong figure can ruin clothes, so the manual is read twice on its own, both readings are compared, and every figure is looked up on the page it is said to come from.
import { defineAgent } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { apart } from '../../../core/isolate.ts';
import { Fail } from '../../../core/store.ts';
import type { Which } from '../machine.ts';
import { READING_RULES, whatIsSent } from './manual-reader.prompt.ts';
import { Reading } from './manual-reader.schema.ts';
import { pagesFor } from './pages-to-read.ts';
import { settle } from './settle-readings.ts';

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
export const manualReader = defineAgent({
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
  limits: { usd: 2, steps: 2 },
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
