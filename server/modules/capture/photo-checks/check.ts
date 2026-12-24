// What a check says, and the small helpers the checks share.
import type { Sharp } from 'sharp';
import type { CheckResult } from '../../../../shared/types.ts';

export const say = (
  id: CheckResult['id'],
  state: CheckResult['state'],
  label: string,
  tip?: string,
): CheckResult => ({ id, state, label, ...(tip && { tip }) });

/** Brightness only, 0 to 255. */
export interface GreyPicture {
  grey: Float32Array;
  width: number;
  height: number;
}
export async function greyOf(picture: Sharp): Promise<GreyPicture> {
  const { data, info } = await picture
    .greyscale()
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { grey: Float32Array.from(data), width: info.width, height: info.height };
}

/** The value that this share of the sorted values lies below: 0.5 is the middle one. */
export const quantile = (sorted: ArrayLike<number>, share: number) =>
  sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0;

export const ascending = (a: number, b: number) => a - b;
