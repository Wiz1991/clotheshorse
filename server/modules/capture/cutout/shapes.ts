// Small tools for shapes in a picture: blurring, resizing, growing, and finding what hangs together. One number per pixel, row by row.

/** Mean over a square of 2 x radius + 1 pixels. At the edge only the pixels that exist count. */
export function boxBlur(
  source: Float32Array,
  width: number,
  height: number,
  radius: number,
): Float32Array {
  return blurColumns(blurRows(source, width, height, radius), width, height, radius);
}

function blurRows(source: Float32Array, width: number, height: number, radius: number) {
  const out = new Float32Array(source.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    let count = 0;
    for (let x = 0; x < Math.min(radius, width); x++) {
      sum += source[row + x];
      count++;
    }
    for (let x = 0; x < width; x++) {
      if (x + radius < width) {
        sum += source[row + x + radius];
        count++;
      }
      if (x - radius - 1 >= 0) {
        sum -= source[row + x - radius - 1];
        count--;
      }
      out[row + x] = sum / count;
    }
  }
  return out;
}

/** All columns at once, a row at a time: walking down each column would be slow in memory. */
function blurColumns(source: Float32Array, width: number, height: number, radius: number) {
  const out = new Float32Array(source.length);
  const sums = new Float64Array(width);
  let count = 0;
  for (let y = 0; y < Math.min(radius, height); y++) {
    count++;
    for (let x = 0; x < width; x++) {
      sums[x] += source[y * width + x];
    }
  }
  for (let y = 0; y < height; y++) {
    if (y + radius < height) {
      count++;
      const entering = (y + radius) * width;
      for (let x = 0; x < width; x++) {
        sums[x] += source[entering + x];
      }
    }
    if (y - radius - 1 >= 0) {
      count--;
      const leaving = (y - radius - 1) * width;
      for (let x = 0; x < width; x++) {
        sums[x] -= source[leaving + x];
      }
    }
    const row = y * width;
    for (let x = 0; x < width; x++) {
      out[row + x] = sums[x] / count;
    }
  }
  return out;
}

/** Another size, with straight lines drawn between neighbouring pixels. */
export function resample(
  source: ArrayLike<number>,
  sourceWidth: number,
  sourceHeight: number,
  width: number,
  height: number,
): Float32Array {
  const out = new Float32Array(width * height);
  const stepX = sourceWidth / width;
  const stepY = sourceHeight / height;
  for (let y = 0; y < height; y++) {
    const fromY = Math.max(0, Math.min(sourceHeight - 1, (y + 0.5) * stepY - 0.5));
    const above = fromY | 0;
    const below = Math.min(sourceHeight - 1, above + 1);
    const down = fromY - above;
    for (let x = 0; x < width; x++) {
      const fromX = Math.max(0, Math.min(sourceWidth - 1, (x + 0.5) * stepX - 0.5));
      const left = fromX | 0;
      const right = Math.min(sourceWidth - 1, left + 1);
      const across = fromX - left;
      const topLeft = source[above * sourceWidth + left];
      const topRight = source[above * sourceWidth + right];
      const bottomLeft = source[below * sourceWidth + left];
      const bottomRight = source[below * sourceWidth + right];
      out[y * width + x] =
        (topLeft + (topRight - topLeft) * across) * (1 - down) +
        (bottomLeft + (bottomRight - bottomLeft) * across) * down;
    }
  }
  return out;
}

/** An area that hangs together: its number of pixels and the box around it, corners included. */
export interface Blob {
  n: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Blobs {
  /** for each pixel its place in the list, 0 for none */
  id: Int32Array;
  /** the first one stands for "none" */
  list: Blob[];
}
/** Connected areas where `on` is not zero. */
export function blobs(on: Uint8Array, width: number, height: number): Blobs {
  const id = new Int32Array(on.length);
  const list: Blob[] = [{ n: 0, x0: 0, y0: 0, x1: 0, y1: 0 }];
  const stack = new Int32Array(on.length);
  for (let start = 0; start < on.length; start++) {
    if (!on[start] || id[start]) {
      continue;
    }
    const own = list.length;
    const blob: Blob = { n: 0, x0: width, y0: height, x1: 0, y1: 0 };
    list.push(blob);
    let waiting = 0;
    stack[waiting++] = start;
    id[start] = own;
    while (waiting) {
      const pixel = stack[--waiting];
      const x = pixel % width;
      const y = (pixel / width) | 0;
      addToBlob(blob, x, y);
      if (x > 0 && on[pixel - 1] && !id[pixel - 1]) {
        id[pixel - 1] = own;
        stack[waiting++] = pixel - 1;
      }
      if (x < width - 1 && on[pixel + 1] && !id[pixel + 1]) {
        id[pixel + 1] = own;
        stack[waiting++] = pixel + 1;
      }
      if (y > 0 && on[pixel - width] && !id[pixel - width]) {
        id[pixel - width] = own;
        stack[waiting++] = pixel - width;
      }
      if (y < height - 1 && on[pixel + width] && !id[pixel + width]) {
        id[pixel + width] = own;
        stack[waiting++] = pixel + width;
      }
    }
  }
  return { id, list };
}

function addToBlob(blob: Blob, x: number, y: number) {
  blob.n++;
  if (x < blob.x0) {
    blob.x0 = x;
  }
  if (x > blob.x1) {
    blob.x1 = x;
  }
  if (y < blob.y0) {
    blob.y0 = y;
  }
  if (y > blob.y1) {
    blob.y1 = y;
  }
}

/** Share of the box around it that a blob covers. */
export const fillOf = (blob: Blob) => blob.n / ((blob.x1 - blob.x0 + 1) * (blob.y1 - blob.y0 + 1));

/** How many sides of the picture it reaches, give or take a pixel. */
export const sidesTouched = (blob: Blob, width: number, height: number) =>
  [blob.x0 <= 1, blob.y0 <= 1, blob.x1 >= width - 2, blob.y1 >= height - 2].filter(Boolean).length;

/** Nowhere at the edge of the picture. */
export const isEnclosed = (blob: Blob, width: number, height: number) =>
  blob.x0 > 0 && blob.y0 > 0 && blob.x1 < width - 1 && blob.y1 < height - 1;

/** 1 where a value is more than a half. */
export function solid(values: Float32Array): Uint8Array {
  const out = new Uint8Array(values.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = values[i] > 0.5 ? 1 : 0;
  }
  return out;
}

/** 1 where a value is a half or less. */
export function hollow(values: Float32Array): Uint8Array {
  const out = new Uint8Array(values.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = values[i] > 0.5 ? 0 : 1;
  }
  return out;
}

export function countOn(shape: Uint8Array) {
  let count = 0;
  for (const value of shape) {
    count += value;
  }
  return count;
}

/** What two shapes share, as a part of what they cover together: 1 is the same shape. */
export function overlap(one: Uint8Array, other: Uint8Array) {
  let both = 0;
  let either = 0;
  for (let i = 0; i < one.length; i++) {
    both += one[i] & other[i];
    either += one[i] | other[i];
  }
  return either ? both / either : 1;
}

/** The shape made larger by about `reach` pixels. */
export function grow(shape: Uint8Array, width: number, height: number, reach: number) {
  const near = boxBlur(Float32Array.from(shape), width, height, reach);
  const out = new Uint8Array(shape.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = near[i] > 1e-4 ? 1 : 0;
  }
  return out;
}

/** The shape made smaller by about `reach` pixels. */
export function shrink(shape: Uint8Array, width: number, height: number, reach: number) {
  const near = boxBlur(Float32Array.from(shape), width, height, reach);
  const out = new Uint8Array(shape.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = near[i] > 1 - 1e-4 ? 1 : 0;
  }
  return out;
}
