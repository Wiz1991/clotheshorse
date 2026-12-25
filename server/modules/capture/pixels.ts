import type { Sharp } from 'sharp';

/** The pixels of a picture, four numbers each: red, green, blue, and how much it covers. */
export async function rgbaOf(picture: Sharp) {
  const { data, info } = await picture.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
