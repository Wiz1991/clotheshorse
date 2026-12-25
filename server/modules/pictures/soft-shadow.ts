// A garment without its ground looks cut out with scissors. The shadow it would throw on the table of a photo studio puts it back on one.
import sharp from 'sharp';

interface Layer {
  blur: number;
  down: number;
  strength: number;
}
/** For a picture 1200 high: a thin line where the cloth touches the table, and a wide faint one from the light above. */
const LAYERS: Layer[] = [
  { blur: 20, down: 14, strength: 0.16 },
  { blur: 4, down: 3, strength: 0.16 },
];

/** How much light the garment takes from the table at each place, from 0 to 255. */
async function shadowOf(cover: Uint8Array, width: number, height: number, layer: Layer) {
  const scale = height / 1200;
  const lowered = Buffer.alloc(width * height);
  lowered.set(
    cover.subarray(0, width * (height - Math.round(layer.down * scale))),
    width * Math.round(layer.down * scale),
  );
  return sharp(lowered, { raw: { width, height, channels: 1 } })
    .blur(Math.max(0.3, layer.blur * scale))
    .toColourspace('b-w')
    .raw()
    .toBuffer();
}

/** The garment keeps every pixel, the shadow lies under it. */
export async function withSoftShadow(garment: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(garment)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const cover = Uint8Array.from({ length: width * height }, (_, i) => data[i * 4 + 3]);
  const shadows = await Promise.all(LAYERS.map(layer => shadowOf(cover, width, height, layer)));
  const ground = Buffer.alloc(width * height * 4); // black, and clear where no shadow falls
  for (let i = 0; i < width * height; i++) {
    const light = LAYERS.reduce(
      (left, { strength }, layer) => left * (1 - (strength * shadows[layer][i]) / 255),
      1,
    );
    ground[i * 4 + 3] = Math.round(255 * (1 - light));
  }
  return sharp(ground, { raw: { width, height, channels: 4 } })
    .composite([{ input: garment }])
    .png()
    .toBuffer();
}
