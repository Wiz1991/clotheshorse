// Is there text on the photo of a label, and is it large enough to read?
import type { Sharp } from 'sharp';
import type { CheckResult } from '../../../../shared/types.ts';
import { lines } from '../care-label/label-ocr.ts';
import { greyOf, say } from './check.ts';

export interface LabelText {
  /** letters in the best line block */
  count: number;
  /** their height in pixels of the photo */
  height: number;
  /** how far they stand out */
  clear: number;
}
const ENOUGH_LETTERS = 12;
/** Some pages of a label hold a few big words, symbols and a code. */
const FEW_LETTERS = 6;

export async function findText(
  picture: () => Sharp,
  width: number,
  height: number,
): Promise<LabelText> {
  const lookAt = async (side: number): Promise<LabelText> => {
    const scale = Math.min(1, side / Math.max(width, height));
    const page = await greyOf(
      picture()
        .resize(Math.round(width * scale), Math.round(height * scale), { fit: 'fill' })
        .normalise(),
    );
    const best = lines(page.grey, page.width, page.height)[0];
    return {
      count: best?.count ?? 0,
      height: (best?.height ?? 0) / scale,
      clear: best?.clear ?? 0,
    };
  };
  const small = await lookAt(700);
  if (small.count >= ENOUGH_LETTERS && small.clear > 8) {
    return small;
  }
  // six times slower, for small print
  const large = await lookAt(1700);
  return small.clear > large.clear * 0.9 ? small : large;
}

/** Changes what was said about the light: the reader levels the picture itself, so a dim label, or white print on black, is fine as long as the letters stand out. */
export function checkText(
  text: LabelText,
  results: CheckResult[],
  brightness: number,
): CheckResult[] {
  const hasText = text.count >= ENOUGH_LETTERS;
  const isTooDark = (result: CheckResult) =>
    result.id === 'light' && result.state === 'bad' && result.label === 'Too dark';
  if (!hasText) {
    // in the dark the light is what has to change first
    return results.some(isTooDark) ? results : [...results, sayNoText(text.count)];
  }
  const forgiven =
    brightness > 18
      ? results.map(result =>
          isTooDark(result) ? say('light', 'warn', 'A little dark', 'Add more light') : result,
        )
      : results;
  return [...forgiven, saySize(text.height)];
}

function sayNoText(count: number) {
  const tip = 'Fill the picture with the label';
  return count >= FEW_LETTERS
    ? say('read', 'warn', 'Little text found', tip)
    : say('read', 'bad', 'No text found', tip);
}

function saySize(height: number) {
  if (height < 9) {
    return say('size', 'bad', 'Text too small', 'Move closer');
  }
  if (height < 14) {
    return say('size', 'warn', 'Text is small', 'Move closer');
  }
  return say('size', 'ok', 'Text is large enough');
}
