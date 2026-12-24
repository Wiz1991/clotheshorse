// Drawings are detailed SVGs, and Safari redraws them on every scroll. Each is turned into a bitmap once, one at a time, and shared by every picture of that size.
import { useEffect, useState } from 'react';

type OnReady = (url: string) => void;

const HEIGHT_PER_WIDTH = 1.2;
/** Safari needs over 100 ms for one drawing. Without a pause after each, a wardrobe full of them holds up every tap for seconds. */
const PAUSE_MS = 100;
const bitmaps = new Map<string, string>();
const waiting = new Map<string, Set<OnReady>>();
let queue: Promise<unknown> = Promise.resolve();

const keyOf = (drawing: string, width: number) => width + drawing;

/** The bitmap of a drawing, as soon as there is one. An empty drawing asks for nothing. */
export function useDrawingBitmap(drawing: string, width: number): string | undefined {
  const [bitmap, setBitmap] = useState(() => {
    const url = drawing && bitmaps.get(keyOf(drawing, width));
    return url ? { drawing, url } : null;
  });
  useEffect(() => {
    if (drawing) {
      return requestBitmap(drawing, width, url => setBitmap({ drawing, url }));
    }
  }, [drawing, width]);
  return bitmap?.drawing === drawing ? bitmap.url : undefined;
}

/** Calls back with the address, at once when it is known. Returns how to stop waiting. */
function requestBitmap(drawing: string, width: number, onReady: OnReady): () => void {
  const key = keyOf(drawing, width);
  const known = bitmaps.get(key);
  if (known) {
    onReady(known);
    return () => {};
  }
  const others = waiting.get(key);
  if (others) {
    others.add(onReady);
  } else {
    waiting.set(key, new Set([onReady]));
    queue = queue.then(() => makeBitmap(key, drawing, width)).then(pause);
  }
  return () => {
    waiting.get(key)?.delete(onReady);
  };
}

const pause = () => new Promise(resolve => setTimeout(resolve, PAUSE_MS));

async function makeBitmap(key: string, drawing: string, width: number) {
  try {
    const blob = await paint(drawing, width);
    if (blob) {
      const url = URL.createObjectURL(blob);
      bitmaps.set(key, url);
      waiting.get(key)?.forEach(onReady => {
        onReady(url);
      });
    }
  } catch {
    /* the SVG stays */
  }
  waiting.delete(key);
}

async function paint(drawing: string, width: number): Promise<Blob | null> {
  const image = new Image();
  image.src = drawing;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round(width * HEIGHT_PER_WIDTH);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise(resolve => canvas.toBlob(resolve));
}
