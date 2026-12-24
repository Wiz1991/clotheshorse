// What a garment measures in one size, from a pasted size chart or from the page of the product.
import { z } from 'zod';
import { TYPES } from '../../../shared/logic.ts';
import type { GarmentFit, GarmentType, ShopPage } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { webUrl } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { Each } from '../../core/user.ts';
import { describe, typeOf } from '../wardrobe/garment-words.ts';
import type { Found, Product } from './product/product-types.ts';
import { readProduct } from './product/read-product.ts';
import { shopPicture } from './product/shop-pictures.ts';
import { LIMITED } from './request-limits.ts';
import { sizeChart } from './size-chart.ts';

const KEEP_PAGE_FOR = 60_000;

const ChartBody = z.object({
  text: z.string().max(60_000).optional(),
  url: z.string().max(2000).optional(),
  type: z.enum(Object.keys(TYPES) as [GarmentType, ...GarmentType[]]).optional(),
  size: z.string().trim().max(40).optional(),
});
interface ChartAnswer {
  fit: GarmentFit;
  note?: string;
  type?: GarmentType;
  name?: string;
  sizes?: string[];
  about?: ShopPage;
}

export function sizeChartRoutes(dresser: Dresser) {
  const { app, store } = dresser;
  const openPage = pageKeeper(dresser);

  app.post('/api/fit/sizechart', LIMITED, async request => {
    const { text, url, type, size } = ChartBody.parse(request.body);
    const done = (data: ChartAnswer) => ({ ok: true, rev: store.rev(), data });
    const hasText = !!text?.trim();
    if (!hasText && !url) {
      throw new Fail(400, 'empty', 'Paste the size chart, or a link to the product.');
    }
    if (type && !size) {
      throw new Fail(400, 'invalid', 'Which size?');
    }
    if (!type && hasText) {
      throw new Fail(400, 'invalid', 'Which type?');
    }
    if (hasText) {
      const { fit, note } = await sizeChart(dresser, text!, type!, size!);
      return done({ fit, note });
    }
    const address = webUrl(url!).href;
    const page = await openPage(address);
    if (!type) {
      return done(await whatItIs(dresser, address, page)); // first of all: what is it?
    }
    if (page.state !== 'ok') {
      return done({ fit: {}, note: noteAbout(page) });
    }
    const { fit, note } = await sizeChart(
      dresser,
      page.html ?? page.text,
      type,
      size!,
      !!page.html,
    );
    return done({ fit, note });
  });
}

/** One product is asked about once for what it is and once for every size, so its page is kept for a minute. */
function pageKeeper(dresser: Dresser) {
  const kept = new Each<{ url: string; page: Found } | null>(() => null);
  return async (url: string) => {
    const before = kept.v;
    if (before?.url === url) {
      return before.page;
    }
    const page = await readProduct(dresser, url, { web: false });
    if (page.state === 'ok') {
      const current = { url, page };
      kept.v = current;
      setTimeout(() => {
        if (kept.v === current) {
          kept.v = null;
        }
      }, KEEP_PAGE_FOR).unref();
    }
    return page;
  };
}

function noteAbout(page: Found) {
  if (page.state === 'ok') {
    return;
  }
  return page.state === 'blocked'
    ? 'This shop does not let the server read its pages. Open the size chart yourself, copy it and paste it here.'
    : page.message;
}

async function whatItIs(dresser: Dresser, url: string, page: Found): Promise<ChartAnswer> {
  if (page.state !== 'ok') {
    return { fit: {}, note: noteAbout(page), type: typeInAddress(url) };
  }
  const { product } = page;
  return {
    fit: {},
    type: typeOf(product.name) ?? typeInAddress(url),
    name: product.name,
    sizes: [...new Set(product.sizes.map(({ size }) => size))],
    about: await shopPageOf(dresser, product),
  };
}

/** What the words in a web address say when the page itself says nothing: /men/trousers/pleated-wool-trousers-p0754.html */
function typeInAddress(url: string): GarmentType | undefined {
  let path = new URL(url).pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    /* as it is */
  }
  const types = path
    .split('/')
    .reverse()
    .map(part => typeOf(part.replace(/\.\w+$/, '').replace(/[-_+.]+/g, ' ')));
  return types.find(Boolean) ?? undefined;
}

async function shopPageOf(dresser: Dresser, product: Product): Promise<ShopPage> {
  const { name, brand, colour, comp, shop, price, currency, images } = product;
  const image = await shopPicture(dresser, images, { max: 1000 }).catch(() => null);
  return {
    shop,
    price,
    currency,
    ...(image && { image }),
    item: { ...describe(name, colour), name, ...(brand && { brand }), comp },
  };
}
