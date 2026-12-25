// What goes along with a question: text from outside, pictures and PDFs.
import type { FilePart } from 'ai';
import sharp from 'sharp';
import { apart } from '../core/isolate.ts';

/** Wrap text from outside so it cannot be mistaken for the question. */
export const quoted = (tag: string, text: string) =>
  `<${tag}>\n${text.replaceAll(`</${tag}`, `< /${tag}`)}\n</${tag}>`;

const MOST_PICTURES = 12;
/** Pictures as JPEG, small enough, and PDFs as they are. */
export async function filesFor(images: Buffer[], pdfs: Buffer[] = []): Promise<FilePart[]> {
  const edge = images.length > 1 ? 1568 : 2200;
  const pictures = images.slice(0, MOST_PICTURES).map(async image => ({
    type: 'file' as const,
    mediaType: 'image/jpeg',
    data: await sharp(image, { limitInputPixels: 80e6 })
      .rotate()
      .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 88 })
      .toBuffer(),
  }));
  const documents = pdfs.map((data, index) => ({
    type: 'file' as const,
    mediaType: 'application/pdf',
    filename: `file-${index + 1}.pdf`,
    data,
  }));
  return [...(await Promise.all(pictures)), ...documents];
}

/** The words of PDFs, for a model that cannot open one. Null when there are hardly any: a scan has none. */
export async function wordsOf(pdfs: Buffer[]): Promise<string | null> {
  const pagesOfEach = await Promise.all(
    pdfs.map(pdf => apart('pages', new Uint8Array(pdf)).catch((): string[] => [])),
  );
  const pages = pagesOfEach.flat();
  const withWords = pages.filter(page => page.replace(/\s/g, '').length > 40);
  if (!withWords.length || withWords.length < pages.length / 2) {
    return null;
  }
  return pages
    .map((page, index) => quoted(`page-${index + 1}`, page))
    .join('\n')
    .slice(0, 400_000);
}
