// Job draft.link: a product link, a code from a tag, words, or the text of a shop page.
import { namesUnkept } from '../../../../shared/language/garment-words.ts';
import { cap, NOT_KEPT } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { hasSearch } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { type ProductLink, productLinkIn } from '../../capture/product-link.ts';
import { colourIn, unkept } from '../../wardrobe/garment-words.ts';
import { wordDraft } from '../../wardrobe/wording.ts';
import { productFromText } from '../product/product-in-text.ts';
import type { MissedPage } from '../product/product-types.ts';
import { readProduct } from '../product/read-product.ts';
import { shopOf } from '../product/shops.ts';
import { type Code, codeOf } from '../product-code.ts';
import { findByLabel, findProducts } from '../product-finder/product-finder.agent.ts';
import { readChart } from '../size-chart.ts';
import { applyProduct } from './apply-product.ts';
import { changeDraft, failDraft, GUESSED_FACTS, READY, UNSURE_WHEN_SEARCHED } from './drafts.ts';
import { factsInAddress, linkIn, wordsInPath } from './shared-link.ts';

export async function runLink(
  dresser: Dresser,
  { id: draftId, text }: { id: string; text: string },
): Promise<void> {
  const draft = dresser.store.get('draft', draftId);
  if (!draft) {
    return;
  }
  const url = linkIn(text);
  // the page itself, copied by hand because the shop keeps servers out
  const isPageText = text.length > 300 || text.trim().split('\n').length > 4;
  if (isPageText) {
    return readPageText(dresser, draftId, text, url ?? draft.item.url);
  }
  if (!url && namesUnkept(text)) {
    return failDraft(dresser, draftId, NOT_KEPT);
  }
  const labelLink = productLinkIn(text);
  if (labelLink) {
    return readLabelLink(dresser, draftId, labelLink);
  }
  return url ? readShopLink(dresser, draftId, url) : lookUpWords(dresser, draftId, text);
}

/* ---------- the text of a page ---------- */
async function readPageText(dresser: Dresser, draftId: string, text: string, url?: string) {
  changeDraft(dresser, draftId, { step: 'Reading the text' });
  const { product, sure } = await productFromText(dresser, text, url);
  if (!product) {
    return failDraft(
      dresser,
      draftId,
      'No product was found in that text. Copy the part of the page with the name, price and composition.',
    );
  }
  await applyProduct(dresser, draftId, { ...product, url: url ?? '' });
  if (!sure) {
    changeDraft(dresser, draftId, ({ unsure }) => ({
      unsure: [...new Set([...unsure, 'name', 'type', 'price'])],
    }));
  }
  changeDraft(dresser, draftId, ({ item }) => {
    if (!item.type || !item.size) {
      return {};
    }
    const chart = readChart(text, item.type, item.size);
    return chart.kind === 'garment' && !item.fit
      ? { item: { ...item, fit: chart.fit, src: { ...item.src, fit: 'shop' } } }
      : {};
  });
}

/* ---------- a link ---------- */
async function readShopLink(dresser: Dresser, draftId: string, url: string) {
  const facts = factsInAddress(url);
  changeDraft(dresser, draftId, ({ item }) => ({
    step: `Opening ${shopOf(new URL(url).hostname).name}`,
    item: { ...facts, ...item, url, src: { ...facts.src, ...item.src } },
  }));
  const page = await readProduct(dresser, url);
  if (page.state !== 'ok') {
    return goOnWithAddress(dresser, draftId, url, page);
  }
  forgetGuesses(dresser, draftId);
  return applyProduct(dresser, draftId, page.product, { html: page.html });
}

/** The address alone may be enough to start with; the person fills in the rest. */
async function goOnWithAddress(dresser: Dresser, draftId: string, url: string, page: MissedPage) {
  const draft = dresser.store.get('draft', draftId);
  if (!draft) {
    return;
  }
  const { item } = draft;
  if (!item.type && wordsInPath(url).some(unkept)) {
    return failDraft(dresser, draftId, NOT_KEPT);
  }
  if (page.state !== 'blocked' || !item.name) {
    return failDraft(dresser, draftId, page.message);
  }
  await wordDraft(dresser, draftId);
  changeDraft(dresser, draftId, {
    ...READY,
    notes: [page.message],
    unsure: (['name', 'type', 'colour', 'size'] as const).filter(
      fact => item.src?.[fact] === 'guess' || !item[fact],
    ),
  });
}

/** Guesses made from the address give way to what the page says. */
function forgetGuesses(dresser: Dresser, draftId: string) {
  changeDraft(dresser, draftId, draft => {
    const src = { ...draft.item.src };
    const item: Partial<Item> = { ...draft.item };
    for (const fact of GUESSED_FACTS) {
      if (src[fact] === 'guess') {
        delete item[fact];
        delete src[fact];
      }
    }
    if (!src.colour) {
      delete item.hex;
    }
    delete item.pattern;
    delete item.texture;
    return { item: { ...item, src } };
  });
}

/** The QR code of a care label. Some brands show the product behind it, others a page about recycling, so the number inside is searched for as well. */
async function readLabelLink(dresser: Dresser, draftId: string, link: ProductLink) {
  const { ean, site, url } = link;
  changeDraft(dresser, draftId, ({ item }) => ({
    step: 'Looking up the label',
    item: { ...item, code: ean, src: { ...item.src, code: 'label' } },
  }));
  const page = await readProduct(dresser, url, { web: false }).catch(() => null);
  if (page?.state === 'ok') {
    return applyProduct(dresser, draftId, page.product, { html: page.html });
  }
  const found = hasSearch() ? await findByLabel(dresser, { ean, ...(site && { site }) }) : null;
  if (found?.exact) {
    return applyProduct(dresser, draftId, found.exact, { others: found.others });
  }
  if (found?.maybe.length) {
    changeDraft(dresser, draftId, {
      ...READY,
      candidates: found.maybe,
      unsure: UNSURE_WHEN_SEARCHED,
    });
    return;
  }
  failDraft(
    dresser,
    draftId,
    'This code leads to no product. Take a photo of the whole label instead.',
  );
}

/* ---------- a code or words ---------- */
async function lookUpWords(dresser: Dresser, draftId: string, text: string) {
  const code = codeOf(text, dresser.store.settings().country);
  if (!code) {
    changeDraft(dresser, draftId, { step: `Searching for "${text.trim().slice(0, 40)}"` });
  } else if (await openPageOfCode(dresser, draftId, text, code)) {
    return;
  }
  if (!hasSearch()) {
    return failDraft(
      dresser,
      draftId,
      code
        ? `${code.shop ?? 'The shop'} could not be asked about ${code.code} directly. Paste the link of the product page.`
        : 'Searching by name is not set up on this server. Paste the link of the product page.',
    );
  }
  const candidates = await findProducts(dresser, text, code);
  if (!candidates.length) {
    return failDraft(
      dresser,
      draftId,
      code
        ? `Nothing was found for ${code.code}. It may no longer be sold. Take a photo of it instead.`
        : 'Nothing was found. Add the shop or the colour, or paste a link.',
    );
  }
  changeDraft(dresser, draftId, { ...READY, candidates, unsure: UNSURE_WHEN_SEARCHED });
}

/** Tries the pages that the shop of this code would have for it. False when none of them is about it. */
async function openPageOfCode(dresser: Dresser, draftId: string, text: string, code: Code) {
  // "Uniqlo 450531 navy"
  const colour = text.length > code.code.length + 3 ? colourIn(text) : null;
  changeDraft(dresser, draftId, ({ item }) => ({
    step: code.shop ? `Looking it up at ${code.shop}` : 'Looking up the barcode',
    item: {
      ...(colour && { colour: cap(colour) }),
      ...item,
      code: code.code,
      src: { ...(colour && { colour: 'you' as const }), ...item.src, code: 'label' },
    },
  }));
  const number = code.code.replace(/\W/g, '');
  for (const url of code.urls) {
    const page = await readProduct(dresser, url, { web: false }).catch(() => null);
    if (page?.state === 'ok' && page.product.url.replace(/\W/g, '').includes(number)) {
      await applyProduct(dresser, draftId, page.product, { html: page.html });
      return true;
    }
  }
  return false;
}
