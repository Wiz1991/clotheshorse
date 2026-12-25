// One door to every service that makes pictures. An order is written down before it is sent, so a restart picks it up again and nothing is paid for twice.
import { createOpenAI } from '@ai-sdk/openai';
import { generateImage, type ImageModel, NoImageGeneratedError } from 'ai';
import type { PictureCall } from '../../shared/types.ts';
import type { Dresser } from '../core/context.ts';
import { Retry } from '../core/jobs.ts';
import { safeFetch } from '../core/safe-fetch.ts';
import { Fail } from '../core/store.ts';
import { budget, hold, NOT_HERE, noMoney, ownServer, refusal } from './language.ts';
import {
  own as address,
  atHome,
  env,
  keyOf,
  modern,
  PROVIDERS,
  type ProviderId,
  BASE as ROOT,
  split,
  wanted,
} from './models.ts';

export type Provider = Exclude<ProviderId, 'anthropic'>;
/** flat: one garment laid flat. one: a single garment on a person. outfit: several garments on a person. */
export type Use = 'flat' | 'one' | 'outfit';
export interface Shot {
  what: 'flatlay' | 'tryon';
  prompt: string /** main picture first, then references, JPEG or PNG */;
  images: Buffer[];
  n: number /** width / height wanted */;
  ratio: number;
  category?: 'tops' | 'bottoms' | 'one-pieces' /** the garment picture shows only the garment */;
  plain?: boolean;
}
/** id: "provider:model", as written down with an order. name: what the service calls it. */
export interface Model {
  id: string;
  name: string;
  label: string;
  from: Provider;
  use: Use[] /** pictures it accepts, main one included */;
  refs: number /** reads the written instructions */;
  text: boolean /** pictures per order */;
  batch: number;
  price: (s: Shot, n: number) => number;
  body: (s: Shot, uri: string[], n: number) => Record<string, unknown>;
}

/* ---------- what exists, checked 22 Dec 2026 ----------
   fal:    https://fal.ai/models/<id>/llms.txt and the OpenAPI file it links. Queue: https://fal.ai/docs/documentation/model-apis/inference/queue
   Gemini: https://aistudio.google.com/docs/image-generation and /docs/pricing, Interactions API
   FASHN:  https://docs.fashn.ai/api-reference/tryon-max and /edit, https://help.fashn.ai/plans-and-pricing/api-pricing ($0.075 a credit)
   OpenAI: https://developers.openai.com/api/docs/guides/image-generation and /docs/pricing
   OpenRouter: https://openrouter.ai/docs/guides/overview/multimodal/image-generation (its jobs that can be asked about later refuse pictures sent along, so it is one long call) */
const RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9'];
const num = (r: string) => {
  const [a, b] = r.split(':').map(Number);
  return a / b;
};
export const nearest = (ratio: number) =>
  RATIOS.reduce((a, b) =>
    Math.abs(Math.log(num(b) / ratio)) < Math.abs(Math.log(num(a) / ratio)) ? b : a,
  );
/** Width and height near a ratio, in steps of 32, no larger in area than `area`. */
const box = (ratio: number, area: number) => ({
  width: Math.floor(Math.sqrt(area * ratio) / 32) * 32,
  height: Math.floor(Math.sqrt(area / ratio) / 32) * 32,
});
const CREDIT = 0.075;
const PRO = 1536 * 1536;
const MP = 1024 * 1024;
const seedream = (s: Shot, uri: string[], n: number) => ({
  prompt: s.prompt,
  image_urls: uri,
  image_size: box(s.ratio, PRO),
  num_images: n,
  output_format: 'png',
});
/** OpenAI: sides in steps of 16, 0.65 to 8.3 megapixels, 1:3 to 3:1. The ones before 2 know three sizes only, which is also what a server of one's own is most likely to take. */
const side = (v: number) => Math.round(v / 16) * 16;
const three = (r: number) => (r > 1.2 ? '1536x1024' : r < 0.83 ? '1024x1536' : '1024x1024');
/** The short side of a picture with a person in it: at 1024 the ribs of a jumper and the face got soft. Measured on 25 December 2026, 1360 x 2048 costs 1.4 cents more than 1024 x 1536. */
const PERSON_SIDE = 1360;
const sized = (name: string, s: Shot) => {
  const short = s.what === 'tryon' ? PERSON_SIDE : 1024;
  const r = Math.min(3, Math.max(1 / 3, s.ratio));
  return /gpt-image-(1\b|1\.|1-)|dall-e/.test(name) || !/gpt-image/.test(name)
    ? three(r)
    : r > 1
      ? `${side(short * r)}x${short}`
      : `${short}x${side(short / r)}`;
};
const quality = (s: Shot) => (s.what === 'flatlay' ? 'medium' : 'high');
/** USD: $30 per million picture tokens out, $8 in, $5 for text. OpenAI does not publish how many a picture takes; 1,450 (medium) and 1,800 (high) a megapixel are what others measured. The bill that comes back is what counts. */
const gptPrice = (s: Shot, n: number) =>
  ((1.024 * 1.024) / Math.min(1, s.ratio)) * (s.what === 'flatlay' ? 1450 : 1800) * 3e-5 * n +
  s.images.length * 1500 * 8e-6 +
  0.003;
const gpt = (name: string, label: string): Bare => ({
  name,
  label,
  from: 'openai',
  use: ['flat', 'one', 'outfit'],
  refs: 16,
  text: true,
  batch: 4,
  price: gptPrice,
  body: (s, _uri, n) => ({ n, size: sized(name, s), quality: quality(s) }),
});
/** What OpenRouter says about one of its picture models: what is charged for, how many pictures it takes along, and in which sizes it draws. */
interface Facts {
  until: number;
  lines: { billable: string; unit: string; cost_usd: number; variant?: string }[];
  refs?: number;
  sizes?: string[];
}
const facts = new Map<string, Facts>();
/** Asked once a day for a model that is in use. Nothing personal. Without an answer the model is counted as an unknown one. */
export async function learnPictures(name: string) {
  const had = facts.get(name);
  if (had && had.until > Date.now()) {
    return;
  }
  try {
    const x = await fetch(
      `${ROOT.openrouter()}/images/models/${name.replace(/:\w+$/, '').split('/').map(encodeURIComponent).join('/')}/endpoints`,
      { signal: AbortSignal.timeout(8_000), redirect: 'error' },
    );
    const j: any = x.ok ? await x.json() : null;
    const all: any[] = (j?.data ?? j)?.endpoints;
    if (!Array.isArray(all) || !all.length) {
      throw new Error('no answer');
    }
    const ranges = all
      .map(e => e.supported_parameters?.input_references?.max)
      .filter((n): n is number => typeof n === 'number');
    const sizes = all[0].supported_parameters?.resolution?.values;
    facts.set(name, {
      until: Date.now() + 864e5,
      lines: all
        .flatMap(e => e.pricing ?? [])
        .filter(l => typeof l?.cost_usd === 'number' && l.cost_usd >= 0),
      ...(ranges.length && { refs: Math.min(...ranges) }),
      sizes: Array.isArray(sizes) ? sizes.map(String) : [],
    });
  } catch {
    facts.set(name, {
      until: Date.now() + 3e5,
      lines: had?.lines ?? [],
      ...(had?.refs !== undefined && { refs: had.refs }),
      ...(had?.sizes && { sizes: had.sizes }),
    });
  }
}
/** For tests. */
export const forgetPictures = () => facts.clear();
const wantedSize = (s: Shot, sizes?: string[]) => {
  // between the two where a model has it: more of the cloth than 1K, and seldom dearer
  const flat = sizes?.includes('1.5K') ? '1.5K' : '1K';
  const w = s.what === 'flatlay' ? flat : '2K';
  return !sizes
    ? w
    : !sizes.length
      ? undefined
      : sizes.includes(w)
        ? w
        : sizes.includes('1K')
          ? '1K'
          : sizes[0];
};
/** USD for one picture from the price list: per picture, per megapixel or per token (1,120 for a small one and 1,680 for a large one, as Google counts them). Of several places the dearest. */
function listed(lines: Facts['lines'], s: Shot, size = '1K') {
  const at = size.toLowerCase();
  const out = lines.filter(l => l.billable === 'output_image');
  const exact = out.filter(l => l.variant?.toLowerCase().split('_').includes(at));
  const high = at === '2k' ? out.filter(l => l.variant === 'high_resolution') : [];
  const plain = out.filter(l => !l.variant);
  const use = [exact, high, plain, out].find(l => l.length) ?? [];
  const cost = (l: Facts['lines'][number], token: number, mp: number) =>
    l.cost_usd * (l.unit === 'image' ? 1 : l.unit === 'megapixel' ? mp : token);
  const take = lines.filter(l => ['input_image', 'input_reference'].includes(l.billable));
  return (
    Math.max(...use.map(l => cost(l, at === '2k' ? 1680 : 1120, at === '2k' ? 4 : 1))) +
    s.images.length * Math.max(0.002, ...take.map(l => cost(l, 1500, 1))) +
    0.005
  );
}
const priced = (name: string) =>
  facts.get(name)?.lines.some(l => l.billable === 'output_image') ?? false;
const routed = (name: string, label: string): Bare => {
  const f = facts.get(name);
  const gpt = /gpt-image/.test(name);
  return {
    name,
    label,
    from: 'openrouter',
    use: f?.refs === 0 ? [] /* it only draws from words */ : ['flat', 'one', 'outfit'],
    refs: f?.refs ?? (gpt ? 16 : 10),
    text: true,
    batch: 1,
    price: gpt
      ? gptPrice
      : priced(name)
        ? (s, n) => listed(f!.lines, s, wantedSize(s, f!.sizes)) * n
        : (_s, n) => GUESS * n,
    body: (s, uri) => {
      const size = wantedSize(s, f?.sizes);
      return {
        model: name,
        prompt: s.prompt,
        input_references: uri.map(url => ({ type: 'image_url', image_url: { url } })),
        ...(gpt
          ? { size: sized(name, s), quality: quality(s) }
          : { aspect_ratio: nearest(s.ratio), ...(size && { resolution: size }) }),
      };
    },
  };
};
/** What a picture of an unknown model is counted as until the bill comes. */
const GUESS = 0.2;
type Bare = Omit<Model, 'id'>;
const google = (name: string, label: string): Bare => ({
  name,
  label,
  from: 'gemini',
  use: ['flat', 'one', 'outfit'],
  refs: 14,
  text: true,
  batch: 1,
  price: s => (s.what === 'flatlay' ? 0.0336 : 0.0504) + 0.002 * s.images.length + 0.005,
  body: s => ({
    generation_config: { thinking_level: 'medium' },
    response_format: {
      type: 'image',
      mime_type: 'image/jpeg',
      aspect_ratio: nearest(s.ratio),
      image_size: s.what === 'flatlay' ? '1K' : '2K',
    },
  }),
});
export const MODELS: Record<string, Model> = Object.fromEntries(
  (
    [
      gpt('gpt-image-2.5-sunburst', 'GPT Image 2.5 Sunburst'),
      gpt('gpt-image-2.6-sunburst', 'GPT Image 2.6 Sunburst'),
      gpt('gpt-image-2.5-flare', 'GPT Image 2.5 Flare'),
      {
        name: 'bytedance/seedream/v5/flash/edit',
        label: 'Seedream 5.0 Flash',
        from: 'fal',
        use: ['flat', 'outfit'],
        refs: 10,
        text: true,
        batch: 6,
        price: (_s, n) => 0.027 * n,
        body: seedream,
      },
      {
        name: 'bytedance/seedream/v5/pro/edit',
        label: 'Seedream 5.0 Pro',
        from: 'fal',
        use: ['flat', 'outfit'],
        refs: 10,
        text: true,
        batch: 6,
        price: (s, n) => (0.0675 + 0.0045 * (s.images.length - 1)) * n,
        body: seedream,
      },
      {
        name: 'alibaba/qwen-image-2.1/edit',
        label: 'Qwen-Image 2.1',
        from: 'fal',
        use: ['flat', 'outfit'],
        refs: 10,
        text: true,
        batch: 4,
        price: (s, n) => (0.036667 + 0.018333 * s.images.length) * n,
        body: (s, uri, n) => ({
          prompt: s.prompt,
          image_urls: uri,
          image_size: box(s.ratio, MP),
          num_images: n,
          output_format: 'png',
          prompt_expander: 'none',
        }),
      },
      // token prices on fal: $35.294 per million image tokens out (1,680 for 2K), $1.764 in, plus some thinking
      {
        name: 'google/nano-banana-3/edit',
        label: 'Nano Banana 3 on fal',
        from: 'fal',
        use: ['flat', 'one', 'outfit'],
        refs: 14,
        text: true,
        batch: 4,
        price: (s, n) =>
          ((s.what === 'flatlay' ? 0.0395 : 0.0593) + 0.002 * s.images.length + 0.005) * n,
        body: (s, uri, n) => ({
          prompt: s.prompt,
          image_urls: uri,
          aspect_ratio: nearest(s.ratio),
          resolution: s.what === 'flatlay' ? '1K' : '2K',
          num_images: n,
          output_format: 'png',
        }),
      },
      {
        name: 'fal-ai/fashn/tryon/v1.6',
        label: 'FASHN 1.6 on fal',
        from: 'fal',
        use: ['one'],
        refs: 2,
        text: false,
        batch: 4,
        price: (_s, n) => CREDIT * n,
        body: (s, uri, n) => ({
          model_image: uri[0],
          garment_image: uri[1],
          category: s.category ?? 'auto',
          garment_photo_type: s.plain ? 'flat-lay' : 'auto',
          mode: 'quality',
          moderation_level: 'conservative',
          num_samples: n,
          output_format: 'png',
        }),
      },
      google('gemini-nano-banana-3', 'Nano Banana 3'),
      // one product picture only; for an outfit FASHN asks for one picture that shows all of it
      {
        name: 'tryon-max',
        label: 'FASHN Try-On Max',
        from: 'fashn',
        use: ['one', 'outfit'],
        refs: 2,
        text: true,
        batch: 4,
        price: (_s, n) => CREDIT * n,
        body: (s, uri, n) => ({
          model_name: 'tryon-max',
          inputs: {
            model_image: uri[0],
            product_image: uri[1],
            prompt: s.prompt,
            resolution: '2k',
            generation_mode: 'balanced',
            num_images: n,
            output_format: 'png',
            return_base64: true,
          },
        }),
      },
      {
        name: 'edit',
        label: 'FASHN Edit',
        from: 'fashn',
        use: ['flat'],
        refs: 2,
        text: true,
        batch: 4,
        price: (_s, n) => CREDIT * n,
        body: (s, uri, n) => ({
          model_name: 'edit',
          inputs: {
            image: uri[0],
            ...(uri[1] && { image_context: uri[1] }),
            prompt: s.prompt,
            resolution: '1k',
            generation_mode: 'balanced',
            num_images: n,
            output_format: 'png',
            return_base64: true,
          },
        }),
      },
      routed('openai/gpt-image-2.5-sunburst', 'GPT Image 2.5 Sunburst'),
      routed('bytedance-seed/seedream-5-0-flash', 'Seedream 5.0 Flash'),
      routed('google/gemini-nano-banana-3', 'Nano Banana 3'),
      routed('meta/muse-image-2', 'Muse Image 2'),
    ] satisfies Bare[]
  )
    .map(m => ({ ...m, id: `${m.from}:${m.name}` }))
    .map(m => [m.id, m]),
);
/** Best first. Flat lays go by how often the garment stayed the same in Photoroom's test of 1 December 2026 (Seedream 5.0 Flash 46%, Nano Banana 2.1 32%, GPT Image 2.5 Sunburst 28%), by price, and by our own test on 15 garments photographed at home (no big mistake by Seedream 5.0 Flash or Nano Banana 3). For one garment on a person a model made for only that, then the best of the others in the same test (Sunburst 49%, Nano Banana 32%), which also takes the most pictures for an outfit.
    https://www.photoroom.com/blog/which-ai-image-model-makes-the-least-ai-slop */
const AUTO: Record<Use, string[]> = {
  flat: [
    'fal:bytedance/seedream/v5/flash/edit',
    'gemini:gemini-nano-banana-3',
    'openrouter:bytedance-seed/seedream-5-0-flash',
    'openai:gpt-image-2.5-sunburst',
    'openrouter:openai/gpt-image-2.5-sunburst',
    'fashn:edit',
  ],
  one: [
    'fashn:tryon-max',
    'fal:fal-ai/fashn/tryon/v1.6',
    'openai:gpt-image-2.5-sunburst',
    'gemini:gemini-nano-banana-3',
    'fal:google/nano-banana-3/edit',
    'openrouter:openai/gpt-image-2.5-sunburst',
    'openrouter:google/gemini-nano-banana-3',
  ],
  outfit: [
    'openai:gpt-image-2.5-sunburst',
    'gemini:gemini-nano-banana-3',
    'fal:google/nano-banana-3/edit',
    'openrouter:openai/gpt-image-2.5-sunburst',
    'openrouter:google/gemini-nano-banana-3',
    'fashn:tryon-max',
  ],
};
/** For a picture that is only looked at once: a cent each, and close to the best in our own test on 24 try-ons. */
const QUICK = ['openrouter:meta/muse-image-2'];
const BASE: Record<'fal' | 'gemini' | 'fashn', () => string> = {
  fal: () => process.env.FAL_BASE_URL || 'https://queue.fal.run',
  gemini: () => process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com',
  fashn: () => process.env.FASHN_BASE_URL || 'https://api.fashn.ai',
};
const base = (p: keyof typeof BASE) => BASE[p]().replace(/\/+$/, '');

/** A model by the name in an order, old names included. One that Dresser does not know gets the usual shape of its service. */
export function modelOf(v: string): Model | undefined {
  const id = modern(v);
  const known = MODELS[id];
  const i = split(id);
  if (!i || i.from === 'anthropic' || (!known && i.from === 'fashn')) {
    return known;
  }
  const { from, model: name } = i;
  const all = { name, label: name, use: ['flat', 'one', 'outfit'] as Use[], text: true };
  // what OpenRouter says about a model is learned later, so its models are made anew each time
  const fixed = from === 'openrouter' ? undefined : known;
  const m: Model = fixed ?? {
    id,
    ...(from === 'openai'
      ? gpt(name, name)
      : from === 'gemini'
        ? google(name, name)
        : from === 'openrouter'
          ? routed(name, known?.label ?? name)
          : from === 'fal'
            ? {
                ...all,
                from,
                refs: 10,
                batch: 1,
                price: () => GUESS,
                body: (s: Shot, uri: string[]) => ({
                  prompt: s.prompt,
                  image_urls: uri,
                  num_images: 1,
                  output_format: 'png',
                }),
              }
            : {
                ...all,
                from: 'other' as const,
                refs: 10,
                batch: 1,
                price: () => GUESS,
                body: (s: Shot) => ({ n: 1, size: three(s.ratio) }),
              }),
  };
  const w = wanted('IMAGE');
  const home = from === 'other' && address('IMAGE');
  const said = w.from === from && w.model === name ? Number(env('IMAGE_PRICE_USD') ?? NaN) : NaN;
  const typed = said >= 0 ? said : home && atHome(home.url) ? 0 : undefined;
  const guess = !known && !/gpt-image-2/.test(name) && !(from === 'openrouter' && priced(name));
  return typed !== undefined
    ? { ...m, price: (_s, n) => typed * n }
    : guess
      ? { ...m, price: (s, n) => Math.max(GUESS * n, m.price(s, n)) }
      : m;
}
export const NO_KEY = NOT_HERE;
/** The model for a job. IMAGE_PROVIDER and IMAGE_MODEL decide; what that model cannot do goes to another one of the same service, never to a second service. Without them the best one whose key is there. `fits` leaves out models that cannot take this case. `quick` puts the cheap one first, and `avoid` is taken only when there is no other; both stay with the service of the usual model. */
export function choose(
  use: Use,
  fits: (m: Model) => boolean = () => true,
  { quick, avoid }: { quick?: boolean; avoid?: string } = {},
): Model | null {
  const w = wanted('IMAGE');
  if (w.bad) {
    return null;
  }
  const ok = (m?: Model): m is Model => !!m && m.use.includes(use) && fits(m);
  const mine = w.from && w.model ? modelOf(`${w.from}:${w.model}`) : undefined;
  if (ok(mine)) {
    return mine;
  }
  const usable = (ids: string[]) =>
    ids.map(i => modelOf(i)!).filter(m => ok(m) && (w.from ? m.from === w.from : keyOf(m.from)));
  const usual = usable(AUTO[use]);
  // the person agreed to the service of the usual model, so no other one gets their photo
  const agreed = [...(quick ? usable(QUICK) : []), ...usual].filter(m => m.from === usual[0]?.from);
  return agreed.find(m => m.id !== avoid) ?? agreed[0] ?? null;
}
/** What is asked before the first order: the prices of the picture models in use. */
export async function learnChosen() {
  await Promise.all(
    [
      ...new Set(
        (['flat', 'one', 'outfit'] as const)
          .flatMap(u => {
            const usual = choose(u);
            return u === 'flat'
              ? [usual]
              : [
                  usual,
                  choose(u, undefined, { quick: true }),
                  choose(u, undefined, { avoid: usual?.id }),
                ];
          })
          .flatMap(m => (m?.from === 'openrouter' ? [m.name] : [])),
      ),
    ].map(learnPictures),
  );
}
export const hasPictures = () => !!choose('flat'),
  hasTryOn = () => !!choose('one') || !!choose('outfit');

/* ---------- orders ---------- */
/** Where an order is written down: inside the flat lay or the try-on it belongs to. */
export interface Book {
  calls: () => PictureCall[];
  save: (c: PictureCall) => void /** false once the person has thrown the job away */;
  alive: () => boolean /** true while the server shuts down: let go now, the order is picked up at the next start */;
  stopping?: () => boolean;
}
export const CANCELLED = 'Cancelled';
export class Gone extends Error {
  final = true;
  constructor() {
    super(CANCELLED);
  }
}
const final = (status: number, code: string, text: string) =>
  Object.assign(new Fail(status, code, text), { final: true });
const again = (text: string, ms = 30_000) => new Retry(text, ms);
const nap = (ms: number) => new Promise(ok => setTimeout(ok, ms));
const PATIENCE = 4 * 6e4;
const TOO_OLD = 50 * 6e4;
const uri = (b: Buffer) =>
  `data:image/${b[0] === 0x89 ? 'png' : 'jpeg'};base64,${b.toString('base64')}`;
/** Only when the connection was never made is it certain that nothing was ordered. */
const neverSent = (e: any) =>
  /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|EHOSTUNREACH|ENETUNREACH|UND_ERR_CONNECT_TIMEOUT|CERT|SSL|TLS/.test(
    String(e?.cause?.code ?? e?.code ?? ''),
  );

/** The model an order is waiting at. It is collected there, whatever has been chosen since. */
export const waitingAt = (calls?: PictureCall[]): Model | undefined => {
  const c = calls?.findLast(x => x.state === 'sent' || x.state === 'sending');
  return c && modelOf(c.model);
};
/** Room left this month for one more order. Shared with everything else that costs money. `keep` also sets the money aside until the answer is called. */
export async function afford(r: Dresser, usd: number, keep = false) {
  if (!usd) {
    return () => {};
  }
  const b = budget(r);
  if (b.left < usd) {
    throw Object.assign(noMoney(r, b), { final: true });
  }
  return keep ? hold(r, usd) : () => {};
}
/** Make `s.n` pictures and return the media ids. Calling it again with the same book and key continues where it stopped. */
export async function make(
  r: Dresser,
  m: Model,
  s: Shot,
  book: Book,
  key: string,
): Promise<string[]> {
  if (m.from === 'openrouter') {
    await learnPictures(m.name);
    m = modelOf(m.id) ?? m;
  }
  const out: string[] = [];
  s = { ...s, images: s.images.slice(0, m.refs) };
  for (let k = 0, left = s.n; left > 0; k++, left -= m.batch) {
    try {
      out.push(...(await order(r, m, s, Math.min(left, m.batch), book, key + k)));
    } catch (e: any) {
      if (!out.length || !e?.final || e instanceof Gone) {
        throw e;
      }
      r.log.warn({ model: m.id, err: e.message }, 'one picture failed, going on with the others');
    }
  }
  return out;
}
async function order(r: Dresser, m: Model, s: Shot, n: number, book: Book, key: string) {
  const kept = { free: () => {} };
  try {
    return await placed(r, m, s, n, book, key, kept);
  } finally {
    kept.free();
  }
}
async function placed(
  r: Dresser,
  m: Model,
  s: Shot,
  n: number,
  book: Book,
  key: string,
  kept: { free: () => void },
): Promise<string[]> {
  let c = book.calls().find(x => x.key === key && x.state !== 'failed');
  const usd = m.price(s, n);
  const secret = m.from === 'other' ? address('IMAGE') && 'none' : keyOf(m.from);
  const who = { from: m.from, model: m.name };
  if (c?.state === 'done') {
    return c.media ?? [];
  }
  const lost = (text: string) => {
    r.store.change(() => {
      book.save({ ...c!, state: 'failed', usd });
      r.store.spend(s.what, usd);
    });
    r.log.warn(who, 'a picture was paid for and lost');
    return final(502, 'images_lost', text);
  };
  const drop = () => r.store.change(() => book.save({ ...c!, state: 'failed' }));
  if (!secret) {
    throw c
      ? lost('This picture could not be collected any more.')
      : final(409, 'no_images', NO_KEY);
  }
  if (c?.state === 'sending') {
    throw lost(
      'The server stopped just as this picture was ordered. It was not ordered again. Try again when you like.',
    );
  }
  const keep = async (got: Got) => {
    if (!got.images.length) {
      if (got.usd) {
        lost('');
      } else {
        drop();
      }
      throw final(422, 'images_empty', 'No picture came back. Try again, or keep the photo.');
    }
    const media: string[] = [];
    for (const b of got.images.slice(0, n)) {
      media.push(
        (
          await r.media.save(b, s.what === 'tryon' ? 'tryon' : 'raw', {
            wait: 10 * 60_000 /* it is paid for */,
          })
        ).id,
      );
    }
    const paid = got.usd ?? (usd / n) * media.length;
    r.store.change(() => {
      book.save({ ...c!, state: 'done', media, usd: paid });
      r.store.spend(s.what, paid);
    });
    return media;
  };
  if (!c) {
    if (!book.alive()) {
      throw new Gone();
    }
    kept.free = await afford(r, usd, true);
    c = { key, model: m.id, at: Date.now(), state: 'sending' };
    r.store.change(() => book.save(c!));
    let res: Got | string;
    try {
      res = await WIRE[m.from].send(m, m.body(s, s.images.map(uri), n), s, secret);
    } catch (e) {
      if (e instanceof Refused || neverSent(e)) {
        drop();
        throw e instanceof Refused
          ? e.say(r, m)
          : again('Pictures are not available right now. Trying again soon.');
      }
      throw lost(
        'The line broke while the picture was being made. It was not ordered again. Try again when you like.',
      );
    }
    if (typeof res !== 'string') {
      return keep(res);
    }
    c = { ...c, id: res, state: 'sent' };
    r.store.change(() => book.save(c!));
  } else {
    kept.free = hold(r, usd); // ordered before a restart
  }
  const wire = WIRE[m.from];
  const end = Date.now() + PATIENCE;
  let wait = 350;
  for (;;) {
    if (!book.alive()) {
      const free = await wire.cancel(m, c.id!, secret).catch(() => false);
      if (!free) {
        r.store.change(() => r.store.spend(s.what, usd));
      }
      throw new Gone();
    }
    let got: Got | null = null;
    try {
      got = await wire.look(m, c.id!, secret);
    } catch (e) {
      if (e instanceof Again) {
        drop();
        throw e.say(r, m);
      } // not charged, so ordering again is safe
      if (e instanceof Refused) {
        if (e.kind !== 'busy') {
          if (e.kind === 'key' || e.kind === 'model') {
            lost('');
          } else {
            drop();
          }
          throw e.say(r, m);
        } // the order itself was taken, so without access to it it still counts as paid
        wait = Math.max(wait, 3000);
      } else {
        r.log.warn(
          { model: m.id, err: String((e as Error)?.message).slice(0, 120) },
          'asking about a picture failed',
        );
      }
    }
    if (got) {
      return keep(got);
    }
    if (Date.now() - c.at > TOO_OLD) {
      throw lost('This picture was never finished. Try again.');
    }
    if (Date.now() > end) {
      throw again('Slow today. Still waiting for the picture.', 20_000);
    }
    for (let t = 0; t < wait && !book.stopping?.(); t += 250) {
      await nap(Math.min(250, wait - t));
    }
    if (book.stopping?.()) {
      throw again('Waiting for the server to come back.', 0);
    }
    wait = Math.min(5000, wait * 1.35);
  }
}

/* ---------- the services ---------- */
interface Got {
  images: Buffer[];
  usd?: number;
}
type Kind = 'key' | 'verify' | 'credit' | 'content' | 'input' | 'busy' | 'model';
/** The service said no. Nothing was made and nothing is charged. */
class Refused extends Error {
  kind: Kind;
  constructor(kind: Kind, detail = '') {
    super(`${kind} ${detail}`.slice(0, 200));
    this.kind = kind;
  }
  /** For the person without a name, for whoever runs the server with everything. */
  say(r: Dresser, m: Model) {
    const off = {
      key: 'the key was not accepted',
      verify: 'the organization has to be verified at the service before it makes pictures',
      credit: 'the account has no credit left',
      model: 'this model is not offered to this key, see IMAGE_MODEL',
    } as Partial<Record<Kind, string>>;
    const why = off[this.kind];
    r.log[why ? 'error' : 'warn'](
      { from: m.from, model: m.name, err: this.message },
      why ? `no pictures: ${why}` : 'picture refused',
    );
    if (why) {
      return final(409, 'images_off', 'Not available right now.');
    }
    if (this.kind === 'content') {
      return final(
        422,
        'images_refused',
        'This picture was turned down. The rules for photos of people are strict. Another photo may work.',
      );
    }
    return this.kind === 'input'
      ? final(422, 'images_input', 'These pictures could not be used. Try a different photo.')
      : again('Busy. Trying again soon.');
  }
}
/** The service broke on its side while making it. */
class Again extends Refused {
  constructor() {
    super('busy', 'failed on their side');
  }
}
interface Wire {
  /** an order number to ask about later, or the pictures themselves */ send: (
    m: Model,
    body: Record<string, unknown>,
    s: Shot,
    key: string,
  ) => Promise<Got | string> /** null: not ready yet */;
  look: (
    m: Model,
    id: string,
    key: string,
  ) => Promise<Got | null> /** true: it will not be charged */;
  cancel: (m: Model, id: string, key: string) => Promise<boolean>;
}
async function http(
  url: string,
  headers: Record<string, string>,
  body?: unknown,
  o: { method?: string; ms?: number } = {},
) {
  const x = await fetch(url, {
    method: o.method ?? (body === undefined ? 'GET' : 'POST'),
    headers: {
      accept: 'application/json',
      ...(body !== undefined && { 'content-type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(o.ms ?? 60_000),
  });
  const t = await x.text();
  let j: any = null;
  try {
    j = JSON.parse(t);
  } catch {
    /* an error page */
  }
  return { status: x.status, j, headers: x.headers };
}
const fromUri = (u: string) => {
  const m = /^data:image\/[\w.+-]+;base64,(.+)$/s.exec(u);
  return m ? Buffer.from(m[1], 'base64') : null;
};
const app = (id: string) => id.split('/').slice(0, 2).join('/'); // fal keeps orders under owner/app, the longer path answers 405
const falKey = (key: string) => ({ authorization: `Key ${key}` });
const falNo = (status: number, j: any): Refused => {
  const first = Array.isArray(j?.detail) ? j.detail[0] : null;
  const type = String(first?.type ?? j?.error_type ?? '');
  const text = typeof j?.detail === 'string' ? j.detail : (first?.msg ?? '');
  if (status === 402 || /balance|exhausted|insufficient credit/i.test(text)) {
    return new Refused('credit');
  }
  if (status === 401 || status === 403) {
    return new Refused('key');
  }
  if (/content_policy|no_media/.test(type)) {
    return new Refused('content', type);
  }
  if (status === 404 || status === 405) {
    return new Refused('model', String(status));
  }
  if (status === 422 || status === 400) {
    return new Refused('input', `${type} ${first?.loc?.join('.') ?? ''}`);
  }
  return new Refused('busy', `${status} ${type}`);
};
/** Pictures made by fal are locked to the account, so they are collected with a short-lived token. */
async function collect(url: string, key?: string): Promise<Buffer> {
  const data = fromUri(url);
  if (data) {
    return data;
  }
  const here = new URL(url);
  const own = process.env.FAL_BASE_URL && here.origin === new URL(base('fal')).origin;
  const get = async (h: Record<string, string> = {}) => {
    if (!own) {
      return safeFetch(url, { max: 60 * 2 ** 20, timeout: 90_000, accept: 'image/*', headers: h });
    }
    const x = await fetch(url, { headers: h, signal: AbortSignal.timeout(60_000) });
    return { status: x.status, body: Buffer.from(await x.arrayBuffer()) };
  };
  let f = await get();
  if (
    [401, 403, 404].includes(f.status) &&
    key &&
    (own || (/(^|\.)fal\.media$/.test(here.hostname) && here.protocol === 'https:'))
  ) {
    const t = await http(
      `${process.env.FAL_BASE_URL ? base('fal') : 'https://rest.fal.ai'}/storage/auth/token?storage_type=fal-cdn-v3`,
      falKey(key),
      { expiration_seconds: 600 },
    );
    if (t.j?.token) {
      f = await get({ authorization: `Bearer ${t.j.token}` });
    }
  }
  if (f.status >= 400 || !f.body.length) {
    throw new Error(`picture download ${f.status}`);
  }
  return f.body;
}
/** A model behind the AI SDK: one long call that cannot be asked about later. It is never tried again by itself, so nothing is ordered twice. */
async function atOnce(
  model: ImageModel,
  s: Shot,
  o: Record<string, unknown>,
  options?: any,
): Promise<Got> {
  try {
    const x = await generateImage({
      model,
      prompt: { text: s.prompt, images: s.images.map(b => new Uint8Array(b)) },
      n: o.n as number,
      size: o.size as `${number}x${number}`,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(290_000),
      providerOptions: options,
    });
    return { images: x.images.map(i => Buffer.from(i.uint8Array)), usd: bill(x.calls) };
  } catch (e) {
    if (NoImageGeneratedError.isInstance(e)) {
      return { images: [], usd: bill(e.calls ?? []) };
    }
    const no = refusal(e);
    if (!no || no.status < 300) {
      throw e;
    }
    // a gateway that gave up says nothing about the order behind it
    if ([408, 502, 504, 524].includes(no.status)) {
      throw new Error('gave up');
    }
    throw new Refused(sdkNo(no), `${no.status} ${no.code}`);
  }
}
const sdkNo = ({ status, text }: { status: number; text: string }): Kind =>
  /insufficient_quota|billing|credit/i.test(text) || status === 402
    ? 'credit'
    : /must be verified|verify (your )?organization/i.test(text)
      ? 'verify'
      : /moderation|safety|content.?policy/i.test(text)
        ? 'content'
        : status === 401 || status === 403
          ? 'key'
          : status === 404 ||
              /model_not_found|model .{0,80}does not exist|invalid_model/i.test(text)
            ? 'model'
            : status === 429 || status >= 500
              ? 'busy'
              : 'input';
/** Tokens at OpenAI's prices for pictures. Other servers send none, or some that mean something else. */
const bill = (
  calls: { usage?: { inputTokens?: number; outputTokens?: number }; providerMetadata?: any }[],
) => {
  const usd = calls.reduce((a, c) => {
    const of: any[] = c.providerMetadata?.openai?.images ?? [];
    const text = of.reduce((n, i) => n + (i.textTokens ?? 0), 0);
    return of.length
      ? a +
          text * 5e-6 +
          Math.max(0, (c.usage?.inputTokens ?? 0) - text) * 8e-6 +
          (c.usage?.outputTokens ?? 0) * 3e-5
      : a;
  }, 0);
  return usd || undefined;
};
const never = {
  async look(): Promise<null> {
    throw new Refused('input', 'nothing to ask about');
  },
  async cancel() {
    return false;
  },
};
const WIRE: Record<Provider, Wire> = {
  openai: {
    send: (m, body, s, key) =>
      atOnce(createOpenAI({ apiKey: key, baseURL: ROOT.openai() }).image(m.name), s, body, {
        openai: { quality: body.quality, outputFormat: 'png' },
      }),
    ...never,
  },
  other: {
    send: (m, body, s) => atOnce(ownServer(address('IMAGE')!).imageModel(m.name), s, body),
    ...never,
  },
  openrouter: {
    async send(_m, body, _s, key) {
      const x = await http(
        `${ROOT.openrouter()}/images`,
        { authorization: `Bearer ${key}` },
        body,
        { ms: 290_000 },
      );
      if ([408, 502, 504, 524].includes(x.status)) {
        throw new Error('gave up');
      }
      if (x.status >= 300) {
        throw new Refused(
          sdkNo({
            status: x.status,
            text: `${x.j?.error?.code ?? ''} ${x.j?.error?.message ?? ''}`,
          }),
          String(x.status),
        );
      }
      const usd = x.j?.usage?.cost;
      return {
        images: (x.j?.data ?? []).flatMap((d: any) =>
          d.b64_json ? [Buffer.from(d.b64_json, 'base64')] : [],
        ),
        usd: typeof usd === 'number' && usd > 0 ? usd : undefined,
      };
    },
    ...never,
  },
  fal: {
    async send(m, body, _s, key) {
      // no copy in their request history; the finished file is private and gone after an hour
      const x = await http(
        `${base('fal')}/${m.name}`,
        {
          ...falKey(key),
          'x-fal-store-io': '0',
          'x-fal-object-lifecycle-preference': JSON.stringify({
            expiration_duration_seconds: 3600,
            initial_acl: { default: 'forbid' },
          }),
        },
        body,
      );
      if (x.status >= 300) {
        throw falNo(x.status, x.j);
      }
      if (!x.j?.request_id) {
        throw new Error('no request id');
      }
      return String(x.j.request_id);
    },
    async look(m, id, key) {
      const at = `${base('fal')}/${app(m.name)}/requests/${encodeURIComponent(id)}`;
      const s = await http(at + '/status', falKey(key));
      if (s.status >= 300) {
        throw falNo(s.status, s.j);
      }
      if (s.j?.status !== 'COMPLETED') {
        return null;
      }
      if (s.j.error) {
        if (/content_policy|no_media/.test(s.j.error_type ?? '')) {
          throw new Refused('content');
        }
        if (/timeout|runner|internal|downstream|unavailable/.test(s.j.error_type ?? '')) {
          throw new Again();
        }
      }
      const x = await http(at, falKey(key));
      if (x.status >= 500) {
        if (s.j.error) {
          throw new Again();
        }
        return null;
      }
      if (x.status >= 300) {
        throw falNo(x.status, x.j);
      }
      if (x.j?.has_nsfw_concepts?.length && x.j.has_nsfw_concepts.every(Boolean)) {
        throw new Refused('content', 'blanked');
      }
      return {
        images: await Promise.all(
          (x.j?.images ?? []).map((i: { url: string }) => collect(i.url, key)),
        ),
      };
    },
    async cancel(m, id, key) {
      const x = await http(
        `${base('fal')}/${app(m.name)}/requests/${encodeURIComponent(id)}/cancel`,
        falKey(key),
        undefined,
        { method: 'PUT', ms: 10_000 },
      );
      return x.status === 200;
    },
  },
  gemini: {
    // image models are not on Google's list for background work, so this one answers in a single long call; store:false keeps no copy there
    async send(m, body, s, key) {
      const x = await http(
        `${base('gemini')}/v1beta/interactions`,
        { 'x-goog-api-key': key, 'api-revision': '2026-05-20' },
        {
          model: m.name,
          input: [
            { type: 'text', text: s.prompt },
            ...s.images.map(b => ({
              type: 'image',
              mime_type: b[0] === 0x89 ? 'image/png' : 'image/jpeg',
              data: b.toString('base64'),
            })),
          ],
          store: false,
          ...body,
        },
        { ms: 300_000 },
      );
      const e = x.j?.error;
      if (x.status >= 300) {
        throw new Refused(
          x.status === 401 || x.status === 403 || /API.?key/i.test(e?.message ?? '')
            ? 'key'
            : x.status === 402
              ? 'credit'
              : x.status === 404
                ? 'model'
                : x.status === 400
                  ? /safety|prohibited|blocked/i.test(e?.message ?? '')
                    ? 'content'
                    : 'input'
                  : 'busy',
          `${x.status} ${e?.status ?? e?.code ?? ''}`,
        );
      }
      const images = (x.j?.steps ?? [])
        .filter((p: any) => p.type === 'model_output')
        .flatMap((p: any) => p.content ?? [])
        .filter((p: any) => p.type === 'image' && p.data)
        .map((p: any) => Buffer.from(p.data, 'base64'))
        .slice(-1);
      if (!images.length) {
        throw new Refused('content', x.j?.status);
      }
      // $1.50 per million in, $7.50 for text and thinking, $30 for picture tokens
      const u = x.j.usage;
      const pic = (u?.output_tokens_by_modality ?? [])
        .filter((t: any) => /image/i.test(t.modality))
        .reduce((a: number, t: any) => a + (t.tokens ?? t.token_count ?? 0), 0);
      return {
        images,
        usd: pic
          ? (u.total_input_tokens ?? 0) * 1.5e-6 +
            pic * 3e-5 +
            (Math.max(0, (u.total_output_tokens ?? 0) - pic) + (u.total_thought_tokens ?? 0)) *
              7.5e-6
          : undefined,
      };
    },
    ...never,
  },
  fashn: {
    async send(_m, body, _s, key) {
      const x = await http(`${base('fashn')}/v1/run`, { authorization: `Bearer ${key}` }, body);
      const e = String(x.j?.error?.name ?? x.j?.error ?? '');
      if (x.status >= 300 || !x.j?.id) {
        throw new Refused(
          e === 'OutOfCredits'
            ? 'credit'
            : x.status === 401
              ? 'key'
              : x.status === 404
                ? 'model'
                : x.status === 400
                  ? 'input'
                  : 'busy',
          `${x.status} ${e}`,
        );
      }
      return String(x.j.id);
    },
    async look(_m, id, key) {
      const x = await http(`${base('fashn')}/v1/status/${encodeURIComponent(id)}`, {
        authorization: `Bearer ${key}`,
      });
      if (x.status >= 300) {
        throw new Refused(
          x.status === 401 ? 'key' : x.status === 404 ? 'model' : 'busy',
          String(x.status),
        );
      }
      if (x.j?.status === 'failed') {
        const e = String(x.j.error?.name ?? '');
        if (/Moderation|ThirdParty/.test(e)) {
          throw new Refused('content', e);
        }
        if (/Image|Input/.test(e)) {
          throw new Refused('input', e);
        }
        throw new Again();
      }
      if (x.j?.status !== 'completed') {
        return null;
      }
      const credits = Number(x.headers.get('x-fashn-credits-used'));
      return {
        images: await Promise.all(
          (x.j.output ?? [])
            .filter((u: unknown) => typeof u === 'string' && u !== '_expired')
            .map((u: string) => collect(u)),
        ),
        usd: credits > 0 ? credits * CREDIT : undefined,
      };
    },
    async cancel() {
      return false;
    },
  },
};
