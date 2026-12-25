// Stand-ins for the picture services on one port: the fal.ai queue, Google's Interactions API, FASHN, OpenAI's image edits (also for a server of one's own that copies them) and OpenRouter. They give back a processed copy of what was sent, so the whole flow runs with no key and nothing leaves this machine.
// In a test:  const f = await startFakePictures(); Object.assign(process.env, f.env); … await f.close();
// By hand:    node tests/fakes/pictures.ts 8898   then start the app with the variables it prints
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import sharp, { type OverlayOptions } from 'sharp';
import { maskOf, plainCut } from '../../server/modules/pictures/fidelity/plain-ground.ts';
import { boundsOf } from '../../shared/pose.ts';

export interface Order {
  service: 'fal' | 'gemini' | 'fashn' | 'openai' | 'openrouter' | 'other';
  model: string;
  prompt: string;
  images: Buffer[];
  n: number;
  body: any;
  headers: http.IncomingHttpHeaders;
  id: string;
  polls: number;
  out?: Buffer[];
  cancelled?: boolean;
}
/** Something else than a normal answer, used once for the next order: an HTTP error, a refusal of the content, a failure on their side, or a broken line after the order was taken. */
export type Odd = { status: number; body?: unknown } | 'content' | 'broken' | 'cut';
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
    (_, k) =>
      new RegExp(`([a-z -]+) \\(picture ${k + 2}\\)`).exec(o.prompt)?.[1] ??
      (o.body.category === 'bottoms' ? 'jeans' : o.prompt),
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
    .resize(
      o.model.endsWith('v1.6')
        ? { width: 864, height: 1296, fit: 'fill' }
        : { height: 2048, withoutEnlargement: true },
    )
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
const DRAW: Draw = (o, k) =>
  /Edit picture 1|Wear the/.test(o.prompt) || /tryon/.test(o.model) ? dress(o) : lay(o, k);

/** What each fal model takes, from its OpenAPI file. Anything else is refused, as the real one ignores or refuses it. */
const FAL: Record<string, { need: string[]; may: string[] }> = {
  'bytedance/seedream/v5/flash/edit': {
    need: ['prompt', 'image_urls'],
    may: [
      'image_size',
      'num_images',
      'output_format',
      'enable_safety_checker',
      'sync_mode',
      'watermark',
      'background',
    ],
  },
  'bytedance/seedream/v5/pro/edit': {
    need: ['prompt', 'image_urls'],
    may: [
      'image_size',
      'num_images',
      'output_format',
      'enable_safety_checker',
      'sync_mode',
      'watermark',
      'background',
      'enhance_prompt_mode',
    ],
  },
  'alibaba/qwen-image-2.1/edit': {
    need: ['prompt', 'image_urls'],
    may: ['image_size', 'num_images', 'output_format', 'prompt_expander', 'guidance_scale', 'seed'],
  },
  'google/nano-banana-3/edit': {
    need: ['prompt', 'image_urls'],
    may: ['num_images', 'aspect_ratio', 'resolution', 'output_format', 'thinking_level'],
  },
  'fal-ai/fashn/tryon/v1.6': {
    need: ['model_image', 'garment_image'],
    may: [
      'category',
      'mode',
      'garment_photo_type',
      'moderation_level',
      'num_samples',
      'output_format',
      'seed',
    ],
  },
};
const pic = (u: string) => {
  const m = /^data:image\/(?:png|jpeg);base64,(.+)$/s.exec(u ?? '');
  return m ? Buffer.from(m[1], 'base64') : null;
};
const wait = (ms: number) => new Promise(ok => setTimeout(ok, ms));

export async function startFakePictures(o: { draw?: Draw; polls?: number } = {}, port = 0) {
  const orders: Order[] = [];
  const odd: Odd[] = [];
  const files = new Map<string, Buffer>();
  const seen: string[] = [];
  const self = {
    draw: o.draw ?? DRAW,
    /** how often an order is asked about before it is ready */ polls: o.polls ?? 1,
    /** milliseconds before the ones that answer in one long call do */ slow: 0,
    credits: 100,
  };
  const render = async (x: Order) =>
    (x.out ??= await Promise.all(Array.from({ length: x.n }, (_, k) => self.draw(x, k))));
  const server = http.createServer(async (req, res) => {
    const parts: Buffer[] = [];
    for await (const p of req) {
      parts.push(p as Buffer);
    }
    const form = /^multipart\//.test(req.headers['content-type'] ?? '');
    const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
    const path = url.pathname;
    const method = req.method ?? 'GET';
    const auth = String(req.headers.authorization ?? '');
    const base = url.origin;
    seen.push(`${method} ${path}`);
    const send = (status: number, body: unknown, h: Record<string, string> = {}) => {
      res.writeHead(status, { 'content-type': 'application/json', ...h });
      res.end(JSON.stringify(body));
    };
    let b: any = {};
    if (parts.length && !form) {
      try {
        b = JSON.parse(Buffer.concat(parts).toString());
      } catch {
        return send(400, { detail: 'not JSON' });
      }
    }
    const take = (
      service: Order['service'],
      model: string,
      prompt: string,
      images: (Buffer | null)[],
      n: number,
    ) => {
      const x: Order = {
        service,
        model,
        prompt,
        images: images as Buffer[],
        n,
        body: b,
        headers: req.headers,
        id: `${service}-${orders.length + 1}`,
        polls: 0,
      };
      orders.push(x);
      return x;
    };
    try {
      /* OpenAI, OpenRouter, and a server of one's own */
      const like = /^\/(openai|openrouter|other)\/v1(\/.*)$/.exec(path);
      const who = like?.[1] as 'openai' | 'openrouter' | 'other';
      if (like) {
        const err = (status: number, code: string, message = code) =>
          send(status, { error: { message, code, type: code } });
        const priced: Record<string, unknown> = {
          'bytedance-seed/seedream-5-5': {
            pricing: [
              { billable: 'output_image', unit: 'image', cost_usd: 0.02 },
              {
                billable: 'output_image',
                unit: 'image',
                cost_usd: 0.035,
                variant: 'high_resolution',
              },
              { billable: 'input_image', unit: 'image', cost_usd: 0.008 },
            ],
            supported_parameters: {
              resolution: { type: 'enum', values: ['1K', '1.5K', '2K'] },
              input_references: { type: 'range', min: 0, max: 10 },
            },
          },
          'krea/krea-2-large': {
            pricing: [{ billable: 'output_image', unit: 'image', cost_usd: 0.06 }],
            supported_parameters: {
              resolution: { type: 'enum', values: ['1K'] },
              input_references: { type: 'range', min: 0, max: 1 },
            },
          },
          'google/gemini-nano-banana-3': {
            pricing: [{ billable: 'output_image', unit: 'token', cost_usd: 0.00003 }],
            supported_parameters: {
              resolution: { type: 'enum', values: ['1K', '2K', '4K'] },
              input_references: { type: 'range', min: 0, max: 14 },
            },
          },
          'words/only': {
            pricing: [{ billable: 'output_image', unit: 'image', cost_usd: 0.01 }],
            supported_parameters: { input_references: { type: 'range', min: 0, max: 0 } },
          },
        };
        const about =
          who === 'openrouter' && /^\/images\/models\/(.+)\/endpoints$/.exec(like[2])?.[1];
        if (about) {
          return priced[about]
            ? send(200, { id: about, endpoints: [priced[about]] })
            : err(404, 'not_found');
        }
        if ((who !== 'other' && !/^Bearer .+/.test(auth)) || auth === 'Bearer bad') {
          return err(401, 'invalid_api_key', 'Incorrect API key provided: bad***key');
        }
        if (method === 'GET') {
          return send(200, { data: [{ id: 'gpt-image-2.5-sunburst' }] });
        }
        if (like[2] !== (who === 'openrouter' ? '/images' : '/images/edits')) {
          return err(404, 'not_found');
        }
        const f = form
          ? await new Response(Buffer.concat(parts), {
              headers: { 'content-type': req.headers['content-type']! },
            }).formData()
          : null;
        if (f) {
          b = Object.fromEntries([...f].filter(([, v]) => typeof v === 'string'));
        }
        const images = f
          ? await Promise.all(
              [...f.entries()]
                .filter(([k, v]) => /^image/.test(k) && typeof v !== 'string')
                .map(async ([, v]) => Buffer.from(await (v as File).arrayBuffer())),
            )
          : (b.input_references ?? []).map((i: any) => pic(i.image_url?.url));
        const x = odd.shift();
        if (typeof x === 'object') {
          return send(
            x.status,
            x.body ?? { error: { message: 'made to fail', code: 'server_error' } },
          );
        }
        if (x === 'content') {
          return err(400, 'moderation_blocked', 'Your request was rejected by the safety system.');
        }
        const [w, h] = String(b.size ?? '')
          .split('x')
          .map(Number);
        if (
          !b.model ||
          !b.prompt ||
          !images.length ||
          images.some((p: unknown) => !p) ||
          (b.size
            ? w % 16 || h % 16 || w * h < 655_360 || w * h > 8_294_400
            : who !== 'openrouter' || !b.aspect_ratio)
        ) {
          return err(400, 'invalid_value', 'size');
        }
        if (self.slow) {
          await wait(self.slow);
        }
        const y = take(who, b.model, b.prompt, images, +(b.n ?? 1));
        if (x === 'cut') {
          return void res.destroy();
        }
        const made = await render(y);
        const tokens = { image_tokens: 1000 * images.length, text_tokens: 400 };
        const out = (b.quality === 'medium' ? 600 : 2500) * y.n;
        return send(200, {
          created: 1,
          data: made.map(p => ({ b64_json: p.toString('base64') })),
          ...(who !== 'openrouter' && { output_format: 'png', size: b.size, quality: b.quality }),
          usage:
            who === 'openrouter'
              ? {
                  prompt_tokens: 1400,
                  completion_tokens: out,
                  total_tokens: 1400 + out,
                  cost: 0.0432,
                }
              : {
                  input_tokens: tokens.image_tokens + tokens.text_tokens,
                  output_tokens: out,
                  total_tokens: tokens.image_tokens + tokens.text_tokens + out,
                  input_tokens_details: tokens,
                },
        });
      }
      /* Google */
      if (path.startsWith('/v1beta/')) {
        if (!req.headers['x-goog-api-key']) {
          return send(403, {
            error: {
              code: 403,
              message: "Method doesn't allow unregistered callers",
              status: 'PERMISSION_DENIED',
            },
          });
        }
        if (req.headers['x-goog-api-key'] === 'bad') {
          return send(400, {
            error: {
              code: 400,
              message: 'API key not valid. Please pass a valid API key.',
              status: 'INVALID_ARGUMENT',
            },
          });
        }
        if (method === 'GET' && path === '/v1beta/models') {
          return send(200, { models: [{ name: 'models/gemini-nano-banana-3' }] });
        }
        if (method !== 'POST' || path !== '/v1beta/interactions') {
          return send(404, { error: { code: 404, message: 'not found', status: 'NOT_FOUND' } });
        }
        const images = (b.input ?? [])
          .filter((p: any) => p.type === 'image')
          .map((p: any) => Buffer.from(p.data, 'base64'));
        const x = odd.shift();
        if (typeof x === 'object') {
          return send(
            x.status,
            x.body ?? { error: { code: x.status, message: 'made to fail', status: 'UNAVAILABLE' } },
          );
        }
        if (b.store !== false || !b.response_format?.aspect_ratio || !images.length) {
          return send(400, {
            error: {
              code: 400,
              message: 'this app must send store:false, a shape and pictures',
              status: 'INVALID_ARGUMENT',
            },
          });
        }
        const y = take(
          'gemini',
          b.model,
          b.input
            .filter((p: any) => p.type === 'text')
            .map((p: any) => p.text)
            .join('\n'),
          images,
          1,
        );
        if (x === 'cut') {
          return void res.destroy();
        }
        if (x === 'content') {
          return send(200, {
            id: y.id,
            status: 'incomplete',
            steps: [
              { type: 'model_output', content: [{ type: 'text', text: 'I cannot do that.' }] },
            ],
          });
        }
        if (self.slow) {
          await wait(self.slow);
        }
        const [img] = await render(y);
        return send(200, {
          id: y.id,
          status: 'completed',
          steps: [
            { type: 'thought' },
            {
              type: 'model_output',
              content: [
                {
                  type: 'image',
                  mime_type: 'image/jpeg',
                  data: (await sharp(img).jpeg({ quality: 95 }).toBuffer()).toString('base64'),
                },
              ],
            },
          ],
          usage: {
            total_input_tokens: 560 * images.length + 300,
            total_output_tokens: b.response_format.image_size === '2K' ? 1680 : 1120,
            output_tokens_by_modality: [
              { modality: 'image', tokens: b.response_format.image_size === '2K' ? 1680 : 1120 },
            ],
            total_thought_tokens: 200,
          },
        });
      }
      /* FASHN */
      if (path === '/v1/run' || path.startsWith('/v1/status/') || path === '/v1/credits') {
        if (!/^Bearer .+/.test(auth) || auth === 'Bearer bad') {
          return send(401, { error: 'UnauthorizedAccess', message: 'Invalid API key' });
        }
        if (path === '/v1/credits') {
          return send(200, {
            credits: { total: self.credits, subscription: 0, on_demand: self.credits },
          });
        }
        if (path === '/v1/run') {
          const x = odd.shift();
          const i = b.inputs ?? {};
          if (typeof x === 'object') {
            return send(x.status, x.body ?? { error: 'ConcurrencyLimitExceeded' });
          }
          const images = (
            b.model_name === 'edit'
              ? [i.image, i.image_context].filter(Boolean)
              : [i.model_image, i.product_image]
          ).map(pic);
          if (images.some(p => !p) || !['edit', 'tryon-max'].includes(b.model_name)) {
            return send(400, { error: 'BadRequest', message: 'inputs' });
          }
          const y = take('fashn', b.model_name, i.prompt ?? '', images, i.num_images ?? 1);
          if (x === 'cut') {
            return void res.destroy();
          }
          (y as any).odd = x;
          return send(200, { id: y.id, error: null });
        }
        const y = orders.find(x => x.id === path.split('/').pop());
        if (!y) {
          return send(404, { error: 'NotFound' });
        }
        if (y.polls++ < self.polls) {
          return send(200, { id: y.id, status: 'processing', output: [], error: null });
        }
        if ((y as any).odd) {
          return send(200, {
            id: y.id,
            status: 'failed',
            output: [],
            error:
              (y as any).odd === 'content'
                ? { name: 'ContentModerationError', message: 'no' }
                : { name: 'PipelineError', message: 'broke' },
          });
        }
        return send(
          200,
          {
            id: y.id,
            status: 'completed',
            output: (await render(y)).map(p => `data:image/png;base64,${p.toString('base64')}`),
            error: null,
          },
          { 'x-fashn-credits-used': String(y.n) },
        );
      }
      /* fal */
      if (path.startsWith('/files/')) {
        const f = files.get(path.split('/').pop()!);
        if (!f) {
          return send(404, {});
        }
        if (auth !== 'Bearer short-lived') {
          return send(403, { detail: 'forbidden' });
        }
        res.writeHead(200, { 'content-type': 'image/png' });
        return void res.end(f);
      }
      if (!/^Key .+/.test(auth) || auth === 'Key bad') {
        return send(401, { detail: 'Authentication is required to access this application.' });
      }
      if (path === '/v1/models/pricing') {
        return send(200, {
          prices: [
            {
              endpoint_id: 'fal-ai/flux/dev',
              unit_price: 0.025,
              unit: 'megapixels',
              currency: 'USD',
            },
          ],
        });
      }
      if (path === '/storage/auth/token') {
        return send(200, {
          token: 'short-lived',
          token_type: 'Bearer',
          expires_at: new Date(Date.now() + 6e5).toISOString(),
        });
      }
      const q = /^\/(.+)\/requests\/([^/]+)(?:\/(status|cancel))?$/.exec(path);
      if (q) {
        const y = orders.find(x => x.id === q[2]);
        if (q[1].split('/').length !== 2) {
          return send(405, { detail: 'Method Not Allowed' });
        }
        if (!y) {
          return send(404, { detail: 'Request not found' });
        }
        const no = (y as any).odd as Odd | undefined;
        if (q[3] === 'cancel') {
          if (y.polls > self.polls) {
            return send(400, { status: 'ALREADY_COMPLETED' });
          }
          y.cancelled = true;
          return send(200, { status: 'CANCELLATION_REQUESTED' });
        }
        if (q[3] === 'status') {
          return send(
            200,
            y.polls++ < self.polls
              ? { status: y.polls === 1 ? 'IN_QUEUE' : 'IN_PROGRESS', request_id: y.id }
              : {
                  status: 'COMPLETED',
                  request_id: y.id,
                  ...(no && {
                    error: 'failed',
                    error_type:
                      no === 'content' ? 'content_policy_violation' : 'runner_disconnected',
                  }),
                },
          );
        }
        if (no) {
          return no === 'content'
            ? send(422, {
                detail: [
                  { loc: ['body', 'prompt'], msg: 'flagged', type: 'content_policy_violation' },
                ],
              })
            : send(503, { detail: 'runner gone', error_type: 'runner_disconnected' });
        }
        return send(200, {
          images: (await render(y)).map((p, k) => {
            files.set(`${y.id}-${k}.png`, p);
            return { url: `${base}/files/${y.id}-${k}.png`, content_type: 'image/png' };
          }),
          seed: 1,
        });
      }
      const model = path.slice(1);
      const rule = FAL[model];
      if (method !== 'POST' || !rule) {
        return send(404, { detail: `Application ${model} not found` });
      }
      const x = odd.shift();
      if (typeof x === 'object') {
        return send(x.status, x.body ?? { detail: 'made to fail' });
      }
      const miss =
        rule.need.find(k => !b[k]) ??
        Object.keys(b).find(k => !rule.need.includes(k) && !rule.may.includes(k));
      const images = (b.image_urls ?? [b.model_image, b.garment_image]).map(pic);
      if (miss || images.some((p: Buffer | null) => !p)) {
        return send(422, {
          detail: [{ loc: ['body', miss ?? 'image_urls'], msg: 'invalid', type: 'value_error' }],
        });
      }
      if (
        b.image_size &&
        (b.image_size.width * b.image_size.height < 921600 ||
          b.image_size.width * b.image_size.height > 4624220)
      ) {
        return send(422, {
          detail: [{ loc: ['body', 'image_size'], msg: 'size', type: 'value_error' }],
        });
      }
      const y = take('fal', model, b.prompt ?? '', images, b.num_images ?? b.num_samples ?? 1);
      if (x === 'cut') {
        return void res.destroy();
      }
      (y as any).odd = x;
      const at = `${base}/${model.split('/').slice(0, 2).join('/')}/requests/${y.id}`;
      send(200, {
        request_id: y.id,
        response_url: at,
        status_url: at + '/status',
        cancel_url: at + '/cancel',
        queue_position: 0,
      });
    } catch (e: any) {
      send(500, { detail: String(e?.message ?? e) });
    }
  });
  await new Promise<void>(ok => server.listen(port, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return Object.assign(self, {
    url,
    orders,
    /** every request, as "GET /path" */ seen,
    /** one-off odd replies for the next orders */ odd,
    /** the newer services have no key here, so that nothing changes for tests that do not ask for them */ env: {
      OPENAI_BASE_URL: url + '/openai/v1',
      OPENROUTER_BASE_URL: url + '/openrouter/v1',
      FAL_BASE_URL: url,
      FAL_KEY: 'fake',
      GEMINI_BASE_URL: url,
      GEMINI_API_KEY: 'fake',
      FASHN_BASE_URL: url,
      FASHN_API_KEY: 'fake',
    },
    close: () =>
      new Promise<void>(ok => {
        server.close(() => ok());
        server.closeAllConnections();
      }),
  });
}
export type FakePictures = Awaited<ReturnType<typeof startFakePictures>>;
if (import.meta.main) {
  const f = await startFakePictures({ polls: 3 }, +(process.argv[2] ?? 8898));
  console.log(
    `fake picture services on ${f.url}\n${Object.entries(f.env)
      .map(([k, v]) => `${k}=${v}`)
      .join(' ')}`,
  );
}
