// Barcodes and QR codes on tags.
import { drawPicture, freeCanvas, openPicture, readPixels } from './files.ts';

export interface Code {
  text: string;
  format: string;
}

declare const BarcodeDetector: {
  new (options?: {
    formats?: string[];
  }): {
    detect: (source: CanvasImageSource) => Promise<{ rawValue: string; format: string }[]>;
  };
  getSupportedFormats?: () => Promise<string[]>;
};

type Reader = typeof import('zxing-wasm/reader');
let reader: Promise<Reader> | null = null;

/** ZXing is large, so it is only fetched for the first code. A failed download is tried again next time. */
function loadReader(): Promise<Reader> {
  reader ??= fetchReader().catch(error => {
    reader = null;
    throw error;
  });
  return reader;
}

async function fetchReader(): Promise<Reader> {
  const [zxing, wasm] = await Promise.all([
    import('zxing-wasm/reader'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ]);
  zxing.prepareZXingModule({
    overrides: {
      locateFile: (file: string, folder: string) =>
        file.endsWith('.wasm') ? wasm.default : folder + file,
    },
  });
  return zxing;
}

/** Barcode or QR code on a photo of a tag. The browser's own reader first where there is one, then ZXing. Null when there is none. */
export async function readCode(file: Blob): Promise<Code | null> {
  const views = drawViews(await openPicture(file));
  try {
    return (await readWithBrowser(views)) ?? (await readWithZxing(views));
  } finally {
    views.forEach(freeCanvas);
  }
}

/** The whole photo and, because a small code in a big photo needs it, the middle at full size. */
function drawViews(image: HTMLImageElement): HTMLCanvasElement[] {
  const { naturalWidth: width, naturalHeight: height } = image;
  const views = [drawPicture(image, 1800)];
  if (Math.max(width, height) > 2400) {
    const middle = { x: width * 0.2, y: height * 0.2, w: width * 0.6, h: height * 0.6 };
    views.push(drawPicture(image, 1800, middle));
  }
  return views;
}

async function readWithBrowser(views: HTMLCanvasElement[]): Promise<Code | null> {
  if (!('BarcodeDetector' in globalThis)) {
    return null;
  }
  try {
    for (const view of views) {
      const codes = await new BarcodeDetector().detect(view);
      const code = codes.find(({ rawValue }) => rawValue);
      if (code) {
        return { text: code.rawValue, format: code.format };
      }
    }
  } catch {
    // the browser has the name but no reader behind it: ZXing takes over
  }
  return null;
}

async function readWithZxing(views: HTMLCanvasElement[]): Promise<Code | null> {
  const zxing = await loadReader();
  for (const view of views) {
    const codes = await zxing.readBarcodes(readPixels(view), {
      tryHarder: true,
      tryRotate: true,
      tryInvert: true,
      tryDownscale: true,
      maxNumberOfSymbols: 4,
    });
    const code = codes.find(({ isValid, text }) => isValid && text);
    if (code) {
      return { text: code.text, format: code.format };
    }
  }
  return null;
}
