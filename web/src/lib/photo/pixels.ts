/** A picture as raw pixels: red, green, blue and alpha, row by row. Takes no browser, so it can be tested without one. */
export interface Px {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
}
/** The brightness of every pixel, 0 to 255. */
export interface GreyPicture {
  values: Float32Array;
  width: number;
  height: number;
}
/** Left, top, right and bottom, in pixels. */
export type Box = [number, number, number, number];

export const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** Half the size, averaging four pixels into one. Averaging also takes out most sensor noise. */
export function halvePicture(picture: Px): Px {
  const width = picture.width >> 1;
  const height = picture.height >> 1;
  const source = picture.data;
  const sourceRow = picture.width * 4;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = y * 2 * sourceRow + x * 8;
      const to = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const upper = from + channel;
        const lower = upper + sourceRow;
        data[to + channel] =
          (source[upper] + source[upper + 4] + source[lower] + source[lower + 4] + 2) >> 2;
      }
      data[to + 3] = 255;
    }
  }
  return { data, width, height };
}

export function toGrey({ data, width, height }: Px): GreyPicture {
  const values = new Float32Array(width * height);
  for (let pixel = 0, at = 0; pixel < values.length; pixel++, at += 4) {
    values[pixel] = 0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2];
  }
  return { values, width, height };
}
