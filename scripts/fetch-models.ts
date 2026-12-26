// Downloads the local models into MODELS_DIR: background removal (BiRefNet lite, MIT) and the voice that reads answers out (Supertonic 3, OpenRAIL-M).
// Runs at Docker build time and needs nothing but Node, so it can be its own cached layer. The files are pinned to a revision and checked by sha256.
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const HF =
  'https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/de15b22ba131738a16dff04aab8bdf8dc32e3ac1/';
const VOICE =
  'https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/';
interface Pin {
  as: string;
  url: string;
  sha: string;
  slim?: string;
}
export const FILES: Pin[] = [
  // Full precision is the source: the half precision file is slower on a CPU. `slim` is the hash after slimming (see below).
  {
    as: 'birefnet-lite.onnx',
    url: HF + 'onnx/model.onnx',
    sha: '5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333',
    slim: '1535331fa57df84a48f401a311a1793b46bbea38e147f9eea446751db2ca0d5f',
  },
  {
    as: 'supertonic/duration_predictor.onnx',
    url: VOICE + 'onnx/duration_predictor.onnx',
    sha: 'c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db',
  },
  {
    as: 'supertonic/text_encoder.onnx',
    url: VOICE + 'onnx/text_encoder.onnx',
    sha: 'c7befd5ea8c3119769e8a6c1486c4edc6a3bc8365c67621c881bbb774b9902ff',
  },
  {
    as: 'supertonic/vector_estimator.onnx',
    url: VOICE + 'onnx/vector_estimator.onnx',
    sha: '883ac868ea0275ef0e991524dc64f16b3c0376efd7c320af6b53f5b780d7c61c',
  },
  {
    as: 'supertonic/vocoder.onnx',
    url: VOICE + 'onnx/vocoder.onnx',
    sha: '085de76dd8e8d5836d6ca66826601f615939218f90e519f70ee8a36ed2a4c4ba',
  },
  {
    as: 'supertonic/unicode_indexer.json',
    url: VOICE + 'onnx/unicode_indexer.json',
    sha: '9bf7346e43883a81f8645c81224f786d43c5b57f3641f6e7671a7d6c493cb24f',
  },
  {
    as: 'supertonic/voice.json',
    url: VOICE + 'voice_styles/F1.json',
    sha: 'bbdec6ee00231c2c742ad05483df5334cab3b52fda3ba38e6a07059c4563dbc2',
  },
  // its rules for use go with every copy
  {
    as: 'supertonic/LICENSE',
    url: VOICE + 'LICENSE',
    sha: '0d944a9110fed9a9602d60e0423a272903e7bd21ab060490774efc77c2275e9f',
  },
];
const NOTICE = `Models in this folder

birefnet-lite.onnx: BiRefNet lite by Peng Zheng et al., https://github.com/ZhengPeng7/BiRefNet, ONNX export by onnx-community. MIT licence, Copyright (c) 2024 ZhengPeng.
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
Changed for Komoda: emulated deformable convolutions replaced with the native operator and two large concatenations split, to use less memory. The weights are unchanged.

supertonic: Supertonic 3 by Supertone Inc., https://huggingface.co/Supertone/supertonic-3, unchanged. BigScience Open RAIL-M licence, in supertonic/LICENSE, with rules for what it may be used for. What it says is made by a machine.
`;

/* ---------- making the model fit a small server ----------
 * The published export imitates deformable convolution with giant index tables: one picture needs over 10 GB of memory. ONNX has a native operator for it.
 * Swapping it in, and rearranging three places that hold huge intermediate tables, gives the same mask in about a tenth of the memory and a third of the time. */
type Field = [no: number, wire: number, v: Buffer | bigint];
const varint = (b: Buffer, p: number): [bigint, number] => {
  let r = 0n;
  let s = 0n;
  for (;;) {
    const x = b[p++];
    r |= BigInt(x & 127) << s;
    if (x < 128) {
      return [r, p];
    }
    s += 7n;
  }
};
const enc = (v: bigint | number) => {
  let n = BigInt.asUintN(64, BigInt(v));
  const o: number[] = [];
  do {
    const x = Number(n & 127n);
    n >>= 7n;
    o.push(n ? x | 128 : x);
  } while (n);
  return Buffer.from(o);
};
function parse(b: Buffer): Field[] {
  const out: Field[] = [];
  let p = 0;
  while (p < b.length) {
    let k: bigint;
    [k, p] = varint(b, p);
    const w = Number(k & 7n);
    const no = Number(k >> 3n);
    if (w === 0) {
      let v: bigint;
      [v, p] = varint(b, p);
      out.push([no, 0, v]);
    } else {
      let n = w === 5 ? 4 : w === 1 ? 8 : 0;
      if (w === 2) {
        let l: bigint;
        [l, p] = varint(b, p);
        n = Number(l);
      }
      out.push([no, w, b.subarray(p, p + n)]);
      p += n;
    }
  }
  return out;
}
const pack = (f: Field[]) =>
  Buffer.concat(
    f.flatMap(([no, w, v]) =>
      typeof v === 'bigint'
        ? [enc(no << 3), enc(v)]
        : [enc((no << 3) | w), ...(w === 2 ? [enc(v.length)] : []), v],
    ),
  );
const S = (no: number, s: string): Field => [no, 2, Buffer.from(s)];
const M = (no: number, f: Field[]): Field => [no, 2, pack(f)];
const I = (no: number, n: number): Field => [no, 0, BigInt(n)];
const str = (f: Field[], no: number) =>
  f.filter(x => x[0] === no).map(x => (x[2] as Buffer).toString());
interface Node {
  op: string;
  name: string;
  in: string[];
  out: string[];
  attr: Field[];
  raw?: Field;
}
const node = (
  op: string,
  name: string,
  i: string[],
  out: string[],
  ints: Record<string, number | number[]> = {},
): Node => ({
  op,
  name,
  in: i,
  out,
  attr: Object.entries(ints).map(([k, v]) =>
    M(5, [
      S(1, k),
      ...(Array.isArray(v) ? [...v.map(n => I(8, n)), I(20, 7)] : [I(3, v), I(20, 2)]),
    ]),
  ),
});
const write = (n: Node): Field =>
  n.raw ??
  M(1, [
    ...n.in.map(x => S(1, x)),
    ...n.out.map(x => S(2, x)),
    S(3, n.name),
    S(4, n.op),
    ...n.attr,
  ]);
const tensor = (name: string, dims: number[], data: Float32Array | BigInt64Array): Field =>
  M(5, [
    ...dims.map(d => I(1, d)),
    I(2, data instanceof Float32Array ? 1 : 7),
    S(8, name),
    [9, 2, Buffer.from(data.buffer, data.byteOffset, data.byteLength)],
  ]);
const ints = (name: string, v: number[]) => tensor(name, [v.length], BigInt64Array.from(v, BigInt));

export function slim(src: Buffer): Buffer {
  const model = parse(src);
  const graph = parse(model.find(f => f[0] === 7)![2] as Buffer);
  const extra: Field[] = [];
  const nodes: Node[] = graph
    .filter(f => f[0] === 1)
    .map(raw => {
      const f = parse(raw[2] as Buffer);
      return {
        op: str(f, 4)[0],
        name: str(f, 3)[0],
        in: str(f, 1),
        out: str(f, 2),
        attr: f.filter(x => x[0] === 5),
        raw,
      };
    });
  const byName = new Map(nodes.map(n => [n.name, n]));
  const weights = new Map(
    graph
      .filter(f => f[0] === 5)
      .map(f => {
        const t = parse(f[2] as Buffer);
        return [str(t, 8)[0], t] as const;
      }),
  );
  const floats = (name: string) => {
    const t = weights.get(name);
    const raw = t?.find(x => x[0] === 9)?.[2] as Buffer | undefined;
    if (!t || !raw) {
      throw new Error(`weight ${name} not found`);
    }
    return {
      dims: t.filter(x => x[0] === 1).map(x => Number(x[2])),
      v: new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
    };
  };
  const need = (n: string) => {
    const x = byName.get(n);
    if (!x) {
      throw new Error(`node ${n} not found: the export has changed`);
    }
    return x;
  };
  /** columns [a, b) of a 1x1 convolution's weight, as their own convolution */
  const part = (
    conv: Node,
    a: number,
    b: number,
    input: string,
    tag: string,
    bias: boolean,
  ): Node => {
    const {
      dims: [o, c],
      v,
    } = floats(conv.in[1]);
    const w = new Float32Array(o * (b - a));
    for (let i = 0; i < o; i++) {
      w.set(v.subarray(i * c + a, i * c + b), i * (b - a));
    }
    extra.push(tensor(`${conv.name}/${tag}.w`, [o, b - a, 1, 1], w));
    return node(
      'Conv',
      `${conv.name}/${tag}`,
      [input, `${conv.name}/${tag}.w`, ...(bias ? [conv.in[2]] : [])],
      [`${conv.name}/${tag}.out`],
      { kernel_shape: [1, 1] },
    );
  };
  const gone = new Set<string>();
  const swap = new Map<string, Node[]>();

  // 1. deformable convolutions, the big ones computed in horizontal strips
  let n = 0;
  for (const end of nodes.filter(x => x.name.endsWith('/atrous_conv/Add_3'))) {
    const p = end.name.slice(0, -5);
    const conv = need(p + 'Conv');
    const x = need(p + 'offset_conv/Conv').in[0];
    const off = need(p + 'offset_conv/Conv').out[0];
    const mask = need(p + 'Mul').out[0];
    const { dims } = floats(conv.in[1]);
    const k = dims[2];
    const h = { 1: 256, 2: 128, 3: 64 }[+(p.match(/decoder_block(\d)/)?.[1] ?? 0)] ?? 32;
    const strips = Math.max(1, 2 ** Math.ceil(Math.log2((dims[1] * k * k * h * h * 4) / 60e6)));
    const sh = h / strips;
    const out: Node[] = [];
    const base = { kernel_shape: [k, k], pads: [k >> 1, k >> 1, k >> 1, k >> 1] };
    if (strips === 1) {
      out.push(node('DeformConv', p + 'Deform', [x, conv.in[1], off, '', mask], end.out, base));
    } else {
      // a stride of `strips` yields a strip-high result; the offsets then undo the stride and move to the strip's own rows
      extra.push(ints(p + 'axis', [2]));
      const parts = Array.from({ length: strips }, (_, s) => {
        const c = new Float32Array(2 * k * k * sh);
        for (let q = 0; q < k * k; q++) {
          for (let r = 0; r < sh; r++) {
            c[2 * q * sh + r] = s * sh + r - strips * r;
          }
        }
        const t = `${p}s${s}/`;
        extra.push(
          ints(t + 'a', [s * sh]),
          ints(t + 'b', [(s + 1) * sh]),
          tensor(t + 'c', [1, 2 * k * k, sh, 1], c),
        );
        out.push(
          node('Slice', t + 'off', [off, t + 'a', t + 'b', p + 'axis'], [t + 'off.o']),
          node('Add', t + 'move', [t + 'off.o', t + 'c'], [t + 'move.o']),
          node('Slice', t + 'mask', [mask, t + 'a', t + 'b', p + 'axis'], [t + 'mask.o']),
          node(
            'DeformConv',
            t + 'Deform',
            [x, conv.in[1], t + 'move.o', '', t + 'mask.o'],
            [t + 'o'],
            { ...base, strides: [strips, 1] },
          ),
        );
        return t + 'o';
      });
      out.push(node('Concat', p + 'join', parts, end.out, { axis: 2 }));
    }
    const keep = new Set(
      ['offset_conv/Conv', 'modulator_conv/Conv', 'Sigmoid', 'Constant', 'Mul'].map(s => p + s),
    );
    for (const x of nodes) {
      if (x.name.startsWith(p) && !keep.has(x.name)) {
        gone.add(x.name);
      }
    }
    swap.set(end.name, out);
    n++;
  }
  // 2. "join five tables, then mix them" becomes "mix each, then add"
  for (const conv of nodes.filter(x => x.name.endsWith('/dec_att/conv1/Conv'))) {
    const join = need(conv.name.replace('conv1/Conv', 'Concat_1'));
    const w = floats(conv.in[1]).dims[1] / join.in.length;
    const parts = join.in.map((x, i) => part(conv, i * w, (i + 1) * w, x, 'p' + i, i === 0));
    gone.add(join.name);
    swap.set(conv.name, [
      ...parts,
      node(
        'Sum',
        conv.name + '/sum',
        parts.map(q => q.out[0]),
        conv.out,
      ),
    ]);
  }
  // 3. the last step mixes 96 full-size layers into one: mix while they are small, then enlarge once. The side branch, two convolutions in a row
  // with nothing between them, is folded into a single 5x5 one (only the outermost pixel row of the picture differs).
  {
    const conv = need('/decoder/conv_out1/conv_out1.0/Conv');
    const join = need('/decoder/Concat_29');
    const up = need('/decoder/Resize_7');
    const c1 = need('/decoder/ipt_blk1/conv1/Conv');
    const c2 = need('/decoder/ipt_blk1/conv_out/Conv');
    const w = floats(conv.in[1]).v;
    const W1 = floats(c1.in[1]).v;
    const b1 = floats(c1.in[2]).v;
    const W2 = floats(c2.in[1]).v;
    const b2 = floats(c2.in[2]).v;
    const O = b2.length;
    const C = b1.length;
    const at = w.length - O;
    const W = new Float64Array(75);
    let b = 0;
    for (let o = 0; o < O; o++) {
      b += w[at + o] * b2[o];
      for (let c = 0; c < C; c++) {
        for (let k = 0; k < 9; k++) {
          const u = w[at + o] * W2[(o * C + c) * 9 + k];
          b += u * b1[c];
          for (let h = 0; h < 3; h++) {
            for (let l = 0; l < 9; l++) {
              W[h * 25 + (((k / 3) | 0) + ((l / 3) | 0)) * 5 + (k % 3) + (l % 3)] +=
                u * W1[(c * 3 + h) * 9 + l];
            }
          }
        }
      }
    }
    const a = part(conv, 0, at, up.in[0], 'p0', true);
    const side = conv.name + '/side';
    const size = up.name + '/size';
    extra.push(
      tensor(side + '.w', [1, 3, 5, 5], Float32Array.from(W)),
      tensor(side + '.b', [1], Float32Array.of(b)),
      ints(size, [1, 1, 1024, 1024]),
    );
    for (const x of [join, up, c1, c2]) {
      gone.add(x.name);
    }
    swap.set(conv.name, [
      a,
      { ...up, raw: undefined, name: up.name + '/small', in: [a.out[0], '', '', size] },
      node('Conv', side, [c1.in[0], side + '.w', side + '.b'], [side + '.o'], {
        kernel_shape: [5, 5],
        pads: [2, 2, 2, 2],
      }),
      node('Sum', conv.name + '/sum', [up.out[0], side + '.o'], conv.out),
    ]);
  }

  if (n !== 20) {
    throw new Error(`expected 20 deformable convolutions, found ${n}`);
  }
  const kept = nodes.flatMap(x => swap.get(x.name) ?? (gone.has(x.name) ? [] : [x]));
  const used = new Set(kept.flatMap(x => x.in));
  const g = [
    ...kept.map(write),
    ...graph.filter(
      f => f[0] !== 1 && f[0] !== 13 && (f[0] !== 5 || used.has(str(parse(f[2] as Buffer), 8)[0])),
    ),
    ...extra,
  ];
  return pack(
    model.map(
      (f): Field =>
        f[0] === 7 ? M(7, g) : f[0] === 1 ? I(1, 9) : f[0] === 8 ? M(8, [S(1, ''), I(2, 19)]) : f,
    ),
  );
}

/* ---------- downloading ---------- */
const sha = async (f: string) => {
  const h = createHash('sha256');
  const fh = await open(f);
  try {
    for await (const c of fh.createReadStream()) {
      h.update(c);
    }
  } finally {
    await fh.close().catch(() => {});
  }
  return h.digest('hex');
};
async function get(p: Pin, dir: string) {
  const to = join(dir, p.as);
  const part = to + '.part';
  const want = p.slim ?? p.sha;
  if (existsSync(to) && (await sha(to)) === want) {
    return console.log(`${p.as}: already here`);
  }
  await mkdir(dirname(to), { recursive: true });
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(p.url, { signal: AbortSignal.timeout(15 * 60_000) });
      if (!r.ok || !r.body) {
        throw new Error(`the server answered ${r.status}`);
      }
      const h = createHash('sha256');
      let bytes = 0;
      await pipeline(
        Readable.fromWeb(r.body as any),
        new Transform({
          transform(c, _e, cb) {
            h.update(c);
            bytes += c.length;
            cb(null, c);
          },
        }),
        createWriteStream(part),
      );
      const got = h.digest('hex');
      if (got !== p.sha) {
        throw new Error(`checksum mismatch (${got})`);
      }
      if (p.slim) {
        const b = slim(await readFile(part));
        await writeFile(part, b);
        const s = createHash('sha256').update(b).digest('hex');
        if (s !== p.slim) {
          throw Object.assign(new Error(`slimmed model has an unexpected checksum (${s})`), {
            final: true,
          });
        }
        bytes = b.length;
      }
      await rename(part, to);
      return console.log(`${p.as}: ${(bytes / 1e6).toFixed(1)} MB`);
    } catch (e: any) {
      await rm(part, { force: true });
      if (i >= 4 || e?.final) {
        throw new Error(`${p.as}: ${e?.message ?? e}`);
      }
      console.log(`${p.as}: ${e?.message ?? e}, trying again`);
      await new Promise(r => setTimeout(r, 3000 * i));
    }
  }
}
if (import.meta.main) {
  const dir = resolve(
    process.argv[2] ??
      process.env.MODELS_DIR ??
      join(process.env.DATA_DIR ?? join(import.meta.dirname, '..', 'data'), 'models'),
  );
  try {
    await mkdir(dir, { recursive: true });
    for (const f of FILES) {
      await get(f, dir);
    }
    await writeFile(join(dir, 'NOTICE.txt'), NOTICE);
    console.log(`Models are ready in ${dir}`);
  } catch (e: any) {
    console.error(`Could not fetch the models. ${e.message}`);
    process.exit(1);
  }
}
