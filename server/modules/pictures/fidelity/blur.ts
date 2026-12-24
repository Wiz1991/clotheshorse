/** Mean over a square of 2 x radius + 1 pixels. Beyond the edge the last pixel is repeated. */
export function blur(source: Float32Array, width: number, height: number, radius: number) {
  const rows = new Float32Array(source.length);
  const out = new Float32Array(source.length);
  const size = 2 * radius + 1;
  for (let y = 0; y < height; y++) {
    let sum = 0;
    for (let x = -radius; x <= radius; x++) {
      sum += source[y * width + within(x, width)];
    }
    for (let x = 0; x < width; x++) {
      rows[y * width + x] = sum / size;
      const entering = source[y * width + within(x + radius + 1, width)];
      sum += entering - source[y * width + within(x - radius, width)];
    }
  }
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let y = -radius; y <= radius; y++) {
      sum += rows[within(y, height) * width + x];
    }
    for (let y = 0; y < height; y++) {
      out[y * width + x] = sum / size;
      const entering = rows[within(y + radius + 1, height) * width + x];
      sum += entering - rows[within(y - radius, height) * width + x];
    }
  }
  return out;
}

function within(place: number, length: number) {
  if (place < 0) {
    return 0;
  }
  return place >= length ? length - 1 : place;
}
