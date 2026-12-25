// A stand-in for the pictures of OpenRouter. It gives back a processed copy of what was sent, so the whole flow runs with no key and nothing leaves this machine.
// In a test:  const f = await startFakePictures(); Object.assign(process.env, f.env); … await f.close();
// By hand:    node tests/fakes/pictures.ts 8898   then start the app with the variables it prints
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import sharp, { type OverlayOptions } from 'sharp';
import { maskOf, plainCut } from '../../server/modules/pictures/fidelity/plain-ground.ts';
import { boundsOf } from '../../shared/pose.ts';

export interface Order {
  model: string;
  prompt: string;
  images: Buffer[];
  n: number;
  body: any;
  headers: http.IncomingHttpHeaders;
}
/** Something else than a normal answer, used once for the next order: an HTTP error, a refusal of the content, no picture at all, or a broken line after the order was taken. */
export type Odd = { status: number; body?: unknown } | 'content' | 'empty' | 'cut';
type Draw = (o: Order, k: number) => Promise<Buffer>;

const LEGS = /jeans|trousers|chinos|sweatpants|leggings|shorts|skirt/;
const FEET = /trainers|boots|shoes|sandals|heels/;
const HEAD = /beanie|cap/;
/** Clothes pasted onto the figure where they belong, everything else untouched. */
async function dress(o: Order): Promise<Buffer> {
  const [person, ...rest] = o.images;
  const { data, info } = await sharp(person)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const b = boundsOf(maskOf(data, info.width, info.height), info.width, info.height) ?? {
    x: info.width * 0.2,
    y: info.height * 0.06,
    w: info.width * 0.6,
    h: info.height * 0.88,
  };
  const names = rest.map(
    (_, k) => new RegExp(`([a-z -]+) \\(picture ${k + 2}\\)`).exec(o.prompt)?.[1] ?? o.prompt,
  );
  const closeups = o.prompt.match(/Picture \d+ is a close-up/g)?.length ?? 0;
  const put: OverlayOptions[] = [];
  for (const [k, g] of rest.slice(0, rest.length - closeups).entries()) {
    const n = names[k];
    const [y, h, w] = HEAD.test(n)
      ? [-0.02, 0.09, 0.3]
      : FEET.test(n)
        ? [0.92, 0.08, 0.5]
        : LEGS.test(n)
          ? [0.44, 0.52, 0.8]
          : [0.17, 0.36, 1.05];
    const cut = await sharp(await plainCut(g))
      .trim()
      .resize({ width: Math.round(b.w * w), height: Math.round(b.h * h), fit: 'inside' })
      .png()
      .toBuffer({ resolveWithObject: true });
    put.push({
      input: cut.data,
      left: Math.max(0, Math.round(b.x + b.w / 2 - cut.info.width / 2)),
      top: Math.max(0, Math.round(b.y + b.h * y)),
    });
  }
  return sharp(await sharp(person).composite(put).png().toBuffer())
    .resize({ height: 2048, withoutEnlargement: true })
    .png()
    .toBuffer();
}
/** The garment again, a touch smoother and lighter. The second version is wider, so there is something for the checks to say. */
async function lay(o: Order, k: number): Promise<Buffer> {
  const m = await sharp(o.images[0]).metadata();
  const even = sharp(o.images[0]).blur(0.6).modulate({ brightness: 1.015 });
  if (!k) {
    return even.png().toBuffer();
  }
  return sharp(
    await even
      .resize({ width: Math.round(m.width! * 1.16), height: m.height, fit: 'fill' })
      .toBuffer(),
  )
    .resize({ width: 1050, height: 1260, fit: 'contain', background: await corner(o.images[0]) })
    .png()
    .toBuffer();
}
const corner = async (b: Buffer) => {
  const [r, g, c] = await sharp(b)
    .extract({ left: 2, top: 2, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer();
  return { r, g, b: c };
};
const DRAW: Draw = (o, k) => (/Edit picture 1/.test(o.prompt) ? dress(o) : lay(o, k));

const pic = (u: string) => {
  const m = /^data:image\/(?:png|jpeg);base64,(.+)$/s.exec(u ?? '');
  return m ? Buffer.from(m[1], 'base64') : null;
};
const wait = (ms: number) => new Promise(ok => setTimeout(ok, ms));

export async function startFakePictures(o: { draw?: Draw } = {}, port = 0) {
  const orders: Order[] = [];
  const odd: Odd[] = [];
  const seen: string[] = [];
  const self = {
    draw: o.draw ?? DRAW,
    /** milliseconds before the answer comes */ slow: 0,
  };
  const server = http.createServer(async (req, res) => {
    const parts: Buffer[] = [];
    for await (const p of req) {
      parts.push(p as Buffer);
    }
    const path = new URL(req.url ?? '/', `http://${req.headers.host}`).pathname;
    seen.push(`${req.method} ${path}`);
    const send = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    const no = (status: number, code: string, message = code) =>
      send(status, { error: { message, code } });
    if (req.method !== 'POST' || path !== '/openrouter/v1/images') {
      return no(404, 'not_found');
    }
    if (!/^Bearer (?!bad)/.test(String(req.headers.authorization))) {
      return no(401, 'invalid_api_key', 'Incorrect API key provided: bad***key');
    }
    const body = JSON.parse(Buffer.concat(parts).toString());
    const images = (body.input_references ?? []).map((i: any) => pic(i.image_url?.url));
    const x = odd.shift();
    if (typeof x === 'object') {
      return send(x.status, x.body ?? { error: { message: 'made to fail', code: 'server_error' } });
    }
    if (x === 'content') {
      return no(400, 'moderation_blocked', 'Your request was rejected by the safety system.');
    }
    const [w, h] = String(body.size ?? '')
      .split('x')
      .map(Number);
    const isSized = body.size
      ? !(w % 16 || h % 16 || w * h < 655_360 || w * h > 8_294_400)
      : body.aspect_ratio && body.resolution;
    if (!body.model || !body.prompt || !images.length || images.includes(null) || !isSized) {
      return no(400, 'invalid_value', 'size');
    }
    if (self.slow) {
      await wait(self.slow);
    }
    const order: Order = {
      model: body.model,
      prompt: body.prompt,
      images,
      n: body.n ?? 1,
      body,
      headers: req.headers,
    };
    orders.push(order);
    if (x === 'cut') {
      return void res.destroy();
    }
    const made = x === 'empty' ? [] : [await self.draw(order, 0)];
    send(200, {
      created: 1,
      data: made.map(p => ({ b64_json: p.toString('base64'), media_type: 'image/png' })),
      usage: { prompt_tokens: 1400, completion_tokens: 600, total_tokens: 2000, cost: 0.0432 },
    });
  });
  await new Promise<void>(ok => server.listen(port, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return Object.assign(self, {
    url,
    orders,
    /** every request, as "GET /path" */ seen,
    /** one-off odd replies for the next orders */ odd,
    env: { OPENROUTER_BASE_URL: url + '/openrouter/v1', OPENROUTER_API_KEY: 'fake' },
    close: () =>
      new Promise<void>(ok => {
        server.close(() => ok());
        server.closeAllConnections();
      }),
  });
}
export type FakePictures = Awaited<ReturnType<typeof startFakePictures>>;
if (import.meta.main) {
  const f = await startFakePictures({}, +(process.argv[2] ?? 8898));
  console.log(
    `fake picture services on ${f.url}\n${Object.entries(f.env)
      .map(([k, v]) => `${k}=${v}`)
      .join(' ')}`,
  );
}
