// The built-in reader: finds the print on a photo of a label, straightens it and recognises the words, on this server itself.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { modelsDir } from '../../../core/paths.ts';
import { blobs, boxBlur } from '../cutout/shapes.ts';
import { type LabelFacts, parseLabel } from './label-text.ts';

export const ocrDir = () => join(modelsDir(), 'ocr');
const LANGS = ['eng', 'fra', 'deu', 'spa', 'ita', 'por', 'nld', 'pol'];
export const hasOcr = () => existsSync(join(ocrDir(), 'eng.traineddata'));
/** Every language is there. While one is missing, a label that cannot be read is not blamed on the photo. */
export const ocrWhole = () => LANGS.every(l => existsSync(join(ocrDir(), `${l}.traineddata`)));
type Engine = import('tesseract.js').Worker;
let engine: Promise<Engine> | undefined;
let idle: NodeJS.Timeout | undefined;
/** Data comes from disk only: without langPath the library would fetch it from the internet. */
async function reader(): Promise<Engine> {
  clearTimeout(idle);
  engine ??= (async () => {
    const { createWorker, OEM } = await import('tesseract.js');
    const langs = LANGS.filter(l => existsSync(join(ocrDir(), `${l}.traineddata`)));
    const w = await createWorker(langs, OEM.LSTM_ONLY, {
      langPath: ocrDir(),
      gzip: false,
      cacheMethod: 'none',
      errorHandler: () => {},
    });
    await w.setParameters(
      {
        user_defined_dpi: '300',
        debug_file: '/dev/null',
      } as any /* else it logs every speck it sees */,
    );
    return w;
  })();
  engine.catch(() => {
    engine = undefined;
  });
  const w = await engine;
  idle = setTimeout(stopLabel, 5 * 60_000).unref();
  return w;
}
export async function stopLabel() {
  clearTimeout(idle);
  const e = engine;
  engine = undefined;
  await (await e?.catch(() => undefined))?.terminate();
}

/** Share of edges around a letter. Print measured .2 to .55, woven cloth .7 and up. */
const BUSY = 0.62;
/** Shapes that look like letters: strong contrast against their surroundings, not too thin, solid or huge, and about as tall as most others. Shapes in busy surroundings are weave, not print: paper is quiet between the letters. What is left comes back in blocks that lie together. */
interface Glyphs {
  ids: Int32Array /** 1 for each shape of this block */;
  keep: Uint8Array;
  height: number;
  count: number;
  dark: boolean /** 0 to 1: how empty the paper around the letters is */;
  quiet: number /** cloth with a coarse weave lies around it */;
  cloth: boolean /** middles of the letters */;
  at: number[][];
}
function glyphs(g: ArrayLike<number>, w: number, h: number): Glyphs[] {
  const f = Float32Array.from(g);
  const r = Math.max(6, Math.round(Math.max(w, h) / 70));
  const m = boxBlur(f, w, h, r);
  const sq = boxBlur(
    f.map(v => v * v),
    w,
    h,
    r,
  );
  const sd = new Float32Array(f.length);
  for (let i = 0; i < sd.length; i++) {
    sd[i] = Math.sqrt(Math.max(0, sq[i] - m[i] * m[i]));
  }
  const sorted = Float32Array.from(sd).sort();
  const grain = sorted[sorted.length >> 1] * 1.3;
  const strong = sorted[(sd.length * 0.97) | 0];
  const needs = [strong * 0.45, strong * 0.18]
    .map(v => Math.max(4, v))
    .filter((v, i) => !i || v > grain); // black print, then pale print next to hard edges
  const out: Glyphs[] = [];
  for (const need of needs) {
    for (const s of [1, -1]) {
      const on = new Uint8Array(f.length);
      for (let i = 0; i < on.length; i++) {
        if (sd[i] > need && (m[i] - f[i]) * s > sd[i] * 0.3) {
          on[i] = 1;
        }
      }
      const { id, list } = blobs(on, w, h);
      const tall = list.map((b, i) => {
        if (!i) {
          return 0;
        }
        const bw = b.x1 - b.x0 + 1;
        const bh = b.y1 - b.y0 + 1;
        const t = Math.max(bw, bh);
        return t >= 5 &&
          t < Math.min(w, h) / 5 &&
          Math.min(bw, bh) > t * 0.12 &&
          b.n > bw * bh * 0.16 &&
          b.n < bw * bh * 0.92 &&
          b.x0 > 0 &&
          b.y0 > 0 &&
          b.x1 < w - 1 &&
          b.y1 < h - 1
          ? t
          : 0;
      });
      const hs = tall.filter(Boolean).sort((a, b) => a - b);
      if (hs.length < 6) {
        continue;
      }
      // letters agree on a height; pick the height most shapes share
      let mid = 0;
      let most = 0;
      for (let i = 0; i < hs.length; i += Math.max(1, hs.length >> 6)) {
        const n = hs.filter(v => v > hs[i] * 0.72 && v < hs[i] * 1.35).length * Math.sqrt(hs[i]);
        if (n > most) {
          most = n;
          mid = hs[i];
        }
      }
      const keep = Uint8Array.from(tall, t => (t > mid * 0.6 && t < mid * 1.6 ? 1 : 0));
      const ink: number[] = [];
      for (let i = 0; i < id.length; i += 3) {
        if (keep[id[i]]) {
          ink.push(Math.abs(m[i] - f[i]));
        }
      }
      const edge = (ink.sort((a, b) => a - b)[ink.length >> 1] ?? 0) * 0.55;
      const busy = new Float32Array(f.length);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          if (Math.abs(f[i + 1] - f[i - 1]) + Math.abs(f[i + w] - f[i - w]) > edge) {
            busy[i] = 1;
          }
        }
      }
      const near = boxBlur(busy, w, h, Math.round(mid * 1.5));
      const at = list.map(b => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]);
      // letters that lie together, found through a grid so that thousands of shapes stay cheap
      const woven: number[] = [];
      const cell = mid * 3.2;
      const grid = new Map<string, number[]>();
      const up = list.map((_, i) => i);
      const root = (i: number): number => {
        while (up[i] !== i) {
          i = up[i] = up[up[i]];
        }
        return i;
      };
      for (let i = 1; i < list.length; i++) {
        if (keep[i]) {
          if (near[Math.round(at[i][1]) * w + Math.round(at[i][0])] > BUSY) {
            keep[i] = 0;
            woven.push(i);
            continue;
          }
          const k = `${(at[i][0] / cell) | 0},${(at[i][1] / cell) | 0}`;
          grid.get(k)?.push(i) ?? grid.set(k, [i]);
        }
      }
      for (const [k, a] of grid) {
        const [gx, gy] = k.split(',').map(Number);
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = -1; dx < 2; dx++) {
            for (const j of grid.get(`${gx + dx},${gy + dy}`) ?? []) {
              for (const i of a) {
                if (
                  i !== j &&
                  Math.abs(at[i][0] - at[j][0]) < cell &&
                  Math.abs(at[i][1] - at[j][1]) < cell
                ) {
                  up[root(i)] = root(j);
                }
              }
            }
          }
        }
      }
      const by = new Map<number, number[]>();
      for (let i = 1; i < list.length; i++) {
        if (keep[i]) {
          const q = root(i);
          by.get(q)?.push(i) ?? by.set(q, [i]);
        }
      }
      const around = (i: number) => near[Math.round(at[i][1]) * w + Math.round(at[i][0])];
      const calm = (b: number[]) => {
        const m = b.map(around).sort((x, y) => x - y)[b.length >> 1];
        return b.filter(i => around(i) < Math.max(m * 1.45, m + 0.1) || !woven.push(i));
      }; // cloth that touches the label is busier than the print on it
      for (const b of [...by.values()]
        .map(calm) /* all of them first: it also fills `woven` */
        .filter(b => b.length >= 6)
        .sort((a, b) => b.length - a.length)
        .slice(0, 3)) {
        const only = new Uint8Array(list.length);
        let n = 0;
        const xs = b.map(i => at[i][0]);
        const ys = b.map(i => at[i][1]);
        const [xa, xb, ya, yb] = [
          Math.min(...xs),
          Math.max(...xs),
          Math.min(...ys),
          Math.max(...ys),
        ];
        const beside = woven.filter(
          i =>
            at[i][0] > xa - mid * 5 &&
            at[i][0] < xb + mid * 5 &&
            at[i][1] > ya - mid * 5 &&
            at[i][1] < yb + mid * 5,
        ).length;
        for (const i of b) {
          only[i] = 1;
          n += around(i);
        }
        out.push({
          ids: id,
          keep: only,
          height: mid,
          count: b.length,
          dark: s === 1,
          quiet: 1 - n / b.length,
          cloth: beside > b.length * 0.15,
          at: b.map(i => at[i]),
        });
      }
    }
  }
  return out;
}
/** How the lines of text run: the angle that makes them level, found from how sharply rows of ink and rows of paper alternate, and where the text is. */
export interface Lines {
  angle: number;
  box: [number, number, number, number];
  height: number;
  dark: boolean;
  count: number /** how clearly rows of text and rows of nothing alternate; noise stays near 1 */;
  clear: number;
  cloth: boolean /** middles of the letters after levelling, from the middle of the photo */;
  at: number[][];
}
export function lines(g: ArrayLike<number>, w: number, h: number): Lines[] {
  const found: Lines[] = [];
  for (const { ids, keep, height, count, dark, quiet, cloth, at } of glyphs(g, w, h)) {
    const pts: number[] = [];
    let n = 0;
    for (const k of ids) {
      if (k && keep[k]) {
        n++;
      }
    }
    const skip = Math.max(1, Math.floor(n / 25000));
    let k = 0;
    let seed = 1;
    const jit = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5; // off the pixel grid, which has lines of its own at 45 degrees
    for (let i = 0; i < ids.length; i++) {
      if (ids[i] && keep[ids[i]] && k++ % skip === 0) {
        pts.push((i % w) - w / 2 + jit(), ((i / w) | 0) - h / 2 + jit());
      }
    }
    const R = Math.ceil(Math.hypot(w, h) / 2) + 4;
    const row = new Float32Array(R * 2);
    const gap = Math.max(2, Math.round(height / 5));
    const score = (deg: number) => {
      const a = (deg * Math.PI) / 180;
      const c = Math.cos(a);
      const q = Math.sin(a);
      row.fill(0);
      for (let i = 0; i < pts.length; i += 2) {
        const v = pts[i] * q + pts[i + 1] * c + R;
        const f = v | 0;
        row[f] += 1 - v + f;
        row[f + 1] += v - f;
      }
      let e = 0;
      for (let i = gap; i < row.length; i++) {
        e += (row[i] - row[i - gap]) ** 2;
      }
      return e;
    };
    let angle = 0;
    let top = -1;
    const all: number[] = [];
    for (let a = -45; a < 135; a += 1.5) {
      const v = score(a);
      all.push(v);
      if (v > top) {
        top = v;
        angle = a;
      }
    }
    const mid = all.sort((a, b) => a - b)[all.length >> 1];
    for (const step of [0.75, 0.4, 0.2]) {
      for (const a of [angle - step, angle + step]) {
        const v = score(a);
        if (v > top) {
          top = v;
          angle = a;
        }
      }
    }
    const clear = (top / (mid || 1)) * Math.min(1, count / 24) * quiet ** 2 * 2.5;
    const a = (angle * Math.PI) / 180;
    const c = Math.cos(a);
    const q = Math.sin(a);
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < pts.length; i += 2) {
      xs.push(pts[i] * c - pts[i + 1] * q);
      ys.push(pts[i] * q + pts[i + 1] * c);
    }
    xs.sort((a, b) => a - b);
    ys.sort((a, b) => a - b);
    const m = xs.length - 1;
    const t = (m * 0.002) | 0;
    const py = height * 2;
    const px = py + (xs[m] - xs[0]) * 0.15;
    found.push({
      angle,
      box: [xs[t] - px, ys[t] - py, xs[m - t] + px, ys[m - t] + py],
      height,
      dark,
      count,
      clear,
      cloth,
      at: at.map(([x, y]) => [
        (x - w / 2) * c - (y - h / 2) * q,
        (x - w / 2) * q + (y - h / 2) * c,
      ]),
    }); // generous, because letters that ran together were not counted
  }
  return found.sort((a, b) => b.clear - a.clear);
}
interface Sheet {
  full: Buffer;
  w: number;
  h: number /** where print was found, best first; sizes in pixels of the full photo */;
  blocks: Lines[];
}
export async function sheetOf(photo: Buffer): Promise<Sheet> {
  const { data: full, info } = await sharp(photo, { limitInputPixels: 80e6 })
    .rotate()
    .greyscale()
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const all: Lines[] = [];
  // small print needs the large copy, large or noisy print the small one
  for (const side of [1700, 700]) {
    const k = Math.min(1, side / Math.max(info.width, info.height));
    const w = Math.round(info.width * k);
    const h = Math.round(info.height * k);
    const g = await sharp(full, { raw: { width: info.width, height: info.height, channels: 1 } })
      .resize(w, h, { fit: 'fill' })
      .toColourspace('b-w')
      .blur(0.8)
      .raw()
      .toBuffer();
    for (const l of lines(g, w, h)) {
      all.push({
        ...l,
        height: l.height / k,
        box: l.box.map(v => v / k) as Lines['box'],
        at: l.at.map(p => p.map(v => v / k)),
      });
    }
    if (k === 1 && Math.max(w, h) <= 700) {
      break;
    }
  }
  // the same print is often found twice; keep the clearer one
  const mid = (l: Lines) => {
    const a = (-l.angle * Math.PI) / 180;
    const x = (l.box[0] + l.box[2]) / 2;
    const y = (l.box[1] + l.box[3]) / 2;
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  };
  const blocks: Lines[] = [];
  for (const l of all.sort((a, b) => b.clear - a.clear)) {
    if (
      !blocks.some(
        b =>
          b.dark === l.dark &&
          Math.hypot(mid(b)[0] - mid(l)[0], mid(b)[1] - mid(l)[1]) <
            Math.max(b.box[2] - b.box[0], b.box[3] - b.box[1]) * 0.3,
      )
    ) {
      blocks.push(l);
    }
  }
  return { full, w: info.width, h: info.height, blocks };
}
/** Level, letters about 34 pixels tall, evenly lit, black on white. */
export async function clean(
  sh: Sheet,
  turn: 0 | 90 | 180 | 270 = 0,
  zoom = 1,
  block = sh.blocks[0],
  only = true,
): Promise<Buffer> {
  const { w, h } = sh;
  const {
    angle,
    box: [x0, y0, x1, y1],
    height,
    dark,
  } = block ?? {
    angle: 0,
    box: [-w / 2, -h / 2, w / 2, h / 2],
    height: Math.max(w, h) / 40,
    dark: true,
  };
  const at = only ? block?.at : undefined;
  const z = Math.max(0.1, Math.min(4, (34 / height) * zoom, 2600 / Math.max(x1 - x0, y1 - y0)));
  const lw = Math.round(w * z);
  const lh = Math.round(h * z);
  const level = await sharp(
    await sharp(sh.full, { raw: { width: w, height: h, channels: 1 } })
      .resize(lw, lh, { fit: 'fill', kernel: z > 1 ? 'cubic' : 'lanczos3' })
      .toColourspace('b-w')
      .raw()
      .toBuffer(),
    { raw: { width: lw, height: lh, channels: 1 } },
  )
    .rotate(angle, { background: '#808080' })
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });
  // grain (night photos) makes the reader slow and unsure: take it out when there is a lot of it
  let grit = 0;
  let dots = 0;
  for (let i = 1; i < level.data.length - 1; i += 7) {
    const e = Math.abs(2 * level.data[i] - level.data[i - 1] - level.data[i + 1]);
    if (e < 60) {
      grit += e;
      dots++;
    }
  }
  if (grit / dots > 6) {
    level.data = await sharp(level.data, {
      raw: { width: level.info.width, height: level.info.height, channels: 1 },
    })
      .median(3)
      .blur(0.7)
      .toColourspace('b-w')
      .raw()
      .toBuffer();
  }
  const W = level.info.width;
  const H = level.info.height;
  const left = Math.max(0, Math.round(W / 2 + x0 * z));
  const top = Math.max(0, Math.round(H / 2 + y0 * z));
  const cw = Math.max(20, Math.min(W - left, Math.round((x1 - x0) * z)));
  const ch = Math.max(20, Math.min(H - top, Math.round((y1 - y0) * z)));
  const c = await sharp(level.data, { raw: { width: W, height: H, channels: 1 } })
    .extract({ left, top, width: cw, height: ch })
    .toColourspace('b-w')
    .raw()
    .toBuffer();
  const n = cw * ch;
  const f = Float32Array.from(c, v => (dark ? v : 255 - v));
  const r = Math.round(30 * zoom);
  const mean = boxBlur(f, cw, ch, r);
  const sq = boxBlur(
    f.map(v => v * v),
    cw,
    ch,
    r,
  );
  const sd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    sd[i] = Math.sqrt(Math.max(0, sq[i] - mean[i] * mean[i]));
  }
  // where there is no ink nothing is amplified, so the grain of the ribbon stays pale
  const floor = Float32Array.from(sd).sort()[(n * 0.8) | 0] * 0.75;
  const o = Buffer.alloc(n);
  for (let i = 0; i < n; i++) {
    const q = (f[i] - mean[i]) / Math.max(sd[i], floor, 5);
    o[i] = Math.max(0, Math.min(255, 235 + q * 105));
  }
  // only the lines that were found, with a little room: cloth beside the label would be read as words
  if (at) {
    const on = new Uint8Array(n);
    const H2 = height * z;
    const fill = (xa: number, xb: number, y: number) => {
      for (let v = Math.max(0, Math.round(y - H2 * 1.25)); v < Math.min(ch, y + H2 * 1.25); v++) {
        on.fill(
          1,
          v * cw + Math.max(0, Math.min(cw, Math.round(xa - H2 * 2.2))),
          v * cw + Math.max(0, Math.min(cw, Math.round(xb + H2 * 2.2))),
        );
      }
    };
    const ps = at
      .map(([x, y]) => [W / 2 + x * z - left, level.info.height / 2 + y * z - top])
      .sort((a, b) => a[0] - b[0]);
    ps.forEach(([x, y], i) => {
      const next = ps.slice(i + 1).find(p => Math.abs(p[1] - y) < H2 * 0.7);
      fill(x, next && next[0] - x < H2 * 7 ? next[0] : x, y);
    }); // a gap within a line belongs to it
    for (let i = 0; i < n; i++) {
      if (!on[i]) {
        o[i] = 255;
      }
    }
  }
  return sharp(o, { raw: { width: cw, height: ch, channels: 1 } })
    .rotate(turn)
    .extend({ top: 24, bottom: 24, left: 24, right: 24, background: '#fff' })
    .png({ compressionLevel: 1 })
    .toBuffer();
}
const worth = (f: LabelFacts, conf: number) =>
  (f.parts[0]?.whole ? 6 : f.parts.length ? 2 : 0) +
  (f.care ? 3 - f.missing.length * 0.5 : 0) +
  (f.size ? 1 : 0) +
  (f.code ? 1.5 : 0) +
  (conf - 60) / 8;
/** Read the label with the built-in reader. Null when it is not installed. */
export function ocrLabel(photo: Buffer) {
  const mine = queue.then(() => readOne(photo));
  queue = mine.catch(() => {});
  return mine;
}
let queue: Promise<unknown> = Promise.resolve(); // one at a time: the reader has one set of settings
async function readOne(photo: Buffer): Promise<(LabelFacts & { confidence: number }) | null> {
  if (!hasOcr()) {
    return null;
  }
  const sh = await sheetOf(photo);
  const w = await reader();
  let best: (LabelFacts & { confidence: number }) | null = null;
  let top = -1;
  type Turn = 0 | 90 | 180 | 270;
  let way: Turn = 0;
  let where: Lines | undefined;
  const end = Date.now() + 12_000;
  const fibres = new Set<string>();
  const look = async (turn: Turn, zoom: number, mode: string, block?: Lines, only = false) => {
    if (Date.now() > end) {
      return true;
    }
    await w.setParameters({ tessedit_pageseg_mode: mode as any });
    const { data } = await w.recognize(await clean(sh, turn, zoom, block, only));
    const f = parseLabel(data.text);
    const v = worth(f, data.confidence);
    const main = f.parts[0];
    if (main?.whole && data.confidence > 60) {
      fibres.add(
        main.comp
          .map(c => c.fibre + c.pct)
          .sort()
          .join(),
      );
    }
    if (v > top) {
      top = v;
      way = turn;
      where = block;
      best = { ...f, confidence: data.confidence };
    }
    // with the surroundings painted out a line can be lost, so fibres read that way want a second look; plain care words do not
    return only
      ? data.confidence >= 90 && !!f.care && !f.missing.length && !/%|\b100\b/.test(data.text)
      : data.confidence >= 84 && v >= 8;
  };
  // upside-down text also gives words now and then, but never with much confidence; sideways is only tried when both make no sense
  for (const b of sh.blocks.length ? sh.blocks.slice(0, 3) : [undefined]) {
    if (b?.cloth && (await look(0, 1, '6', b, true))) {
      return best;
    }
    if ((await look(0, 1, '6', b)) || (await look(180, 1, '6', b))) {
      return best;
    }
    if (top >= 5) {
      break;
    }
  }
  if (top < 5) {
    await look(90, 1, '6', sh.blocks[0]);
    await look(270, 1, '6', sh.blocks[0]);
  }
  if (top < 9) {
    for (const [z, m, only] of [
      [1, '6', true],
      [0.7, '4', false],
      [1.35, '11', false],
    ] as const) {
      if (await look(way, z, m, where, only)) {
        break; // first without the cloth around it
      }
    }
  }
  if (best && fibres.size > 1) {
    (best as LabelFacts).doubt = true;
  }
  return best;
}
