// Barcodes and QR codes from a photo: swing tags, receipts, care labels. Nothing leaves the server.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import sharp, { type Sharp } from 'sharp';
import { prepareZXingModule, type ReaderOptions, readBarcodes } from 'zxing-wasm/reader';

export interface Code {
  text: string;
  format: string;
}
let ready: Promise<unknown> | undefined;
/** The library would fetch its engine from a CDN; ours is read from disk. */
const engine = () =>
  (ready ??= readFile(createRequire(import.meta.url).resolve('zxing-wasm/reader/zxing_reader.wasm'))
    .then(b =>
      prepareZXingModule({
        overrides: {
          wasmBinary: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer,
        },
        fireImmediately: true,
      }),
    )
    .catch(e => {
      ready = undefined;
      throw e;
    }));
const OPT: ReaderOptions = {
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  tryDownscale: true,
  maxNumberOfSymbols: 8,
  formats: [
    'EAN13',
    'EAN8',
    'UPCA',
    'UPCE',
    'Code128',
    'Code39',
    'Code93',
    'ITF',
    'QRCode',
    'DataMatrix',
    'PDF417',
    'Aztec',
  ],
  minLineCount: 2,
};
/** EAN and UPC end in a check digit. */
export function validEan(s: string) {
  if (!/^(\d{8}|\d{12,14})$/.test(s)) {
    return false;
  }
  const d = [...s].map(Number);
  const c = d.pop()!;
  return (10 - (d.reverse().reduce((t, v, i) => t + v * (i % 2 ? 1 : 3), 0) % 10)) % 10 === c;
}
const pretty = (f: string) =>
  ({
    EAN13: 'EAN-13',
    EAN8: 'EAN-8',
    UPCA: 'UPC-A',
    UPCE: 'UPC-E',
    Code128: 'Code 128',
    Code39: 'Code 39',
    Code93: 'Code 93',
    QRCode: 'QR',
    DataMatrix: 'Data Matrix',
  })[f] ?? f;
/** A product number is worth more than a web address, and that more than a store's own number. */
const rank = (c: Code) =>
  validEan(c.text) ? 0 : /^https?:\/\//i.test(c.text) ? 1 : /^[\w-]{6,24}$/.test(c.text) ? 2 : 3;

/** Every code in the photo, the most useful first. Looks at the whole picture, then at enlarged parts, then at slanted copies, and stops as soon as something is found. */
export async function readCodes(photo: Buffer, budgetMs = 6000): Promise<Code[]> {
  await engine();
  const end = Date.now() + budgetMs;
  const base = sharp(photo, { limitInputPixels: 80e6 })
    .rotate()
    .greyscale()
    .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true });
  const {
    data,
    info: { width: W, height: H },
  } = await base.raw().toBuffer({ resolveWithObject: true });
  const src = () => sharp(data, { raw: { width: W, height: H, channels: 1 } });
  const scan = async (img: Sharp): Promise<Code[]> => {
    const { data: g, info } = await img
      .toColourspace('b-w')
      .raw()
      .toBuffer({ resolveWithObject: true });
    const rgba = new Uint8ClampedArray(info.width * info.height * 4);
    for (let i = 0, n = info.width * info.height; i < n; i++) {
      rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = g[i * info.channels];
      rgba[i * 4 + 3] = 255;
    }
    const seen = new Set<string>();
    const found = await readBarcodes(
      { data: rgba, width: info.width, height: info.height, colorSpace: 'srgb' } as ImageData,
      OPT,
    );
    return found
      .filter(
        r =>
          r.isValid &&
          r.text.trim() &&
          (!/^(EAN|UPC)/.test(r.format) || r.format === 'UPCE' || validEan(r.text)) &&
          !seen.has(r.text) &&
          seen.add(r.text),
      )
      .map(r => ({ text: r.text.trim().slice(0, 500), format: pretty(r.format) }))
      .sort((a, b) => rank(a) - rank(b));
  };
  const small = Math.max(W, H);
  const steps: (() => Sharp)[] = [
    () => (small > 1300 ? src().resize({ width: Math.round((W * 1200) / small) }) : src()),
    () => src().normalise().sharpen({ sigma: 1.2 }),
  ];
  // tiles overlap by a third, so a code on a seam is whole in one of them
  for (const n of [2, 3]) {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const w = Math.min(W, Math.round((W / n) * 1.34));
        const h = Math.min(H, Math.round((H / n) * 1.34));
        const left = Math.min(W - w, Math.round((x * W) / n));
        const top = Math.min(H - h, Math.round((y * H) / n));
        steps.push(() =>
          src()
            .extract({ left, top, width: w, height: h })
            .resize({ width: Math.min(1800, w * 2), kernel: 'cubic' })
            .normalise()
            .sharpen({ sigma: 1 }),
        );
      }
    }
  }
  const slant = [15, -15, 30, -30, 45].map(
    a => () =>
      src()
        .resize({ width: Math.min(W, Math.round((W * 1600) / small)) })
        .rotate(a, { background: '#808080' })
        .normalise(),
  );
  steps.splice(2, 0, ...slant);
  for (const s of steps) {
    const r = await scan(s());
    if (r.length) {
      return r;
    }
    if (Date.now() > end) {
      break;
    }
  }
  return [];
}
export const readCode = async (photo: Buffer, budgetMs?: number): Promise<Code | null> =>
  (await readCodes(photo, budgetMs))[0] ?? null;
