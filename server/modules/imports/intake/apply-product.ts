// Fills a draft with what a product page says, and with its picture.
import { NOT_KEPT } from '../../../../shared/logic.ts';
import type { Draft, Item } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { apart } from '../../../core/isolate.ts';
import { labelDoubts } from '../../capture/draft-product.ts';
import { identify } from '../../capture/identify.ts';
import { isSameColour } from '../../capture/shade.ts';
import { unkept } from '../../wardrobe/garment-words.ts';
import { wordDraft } from '../../wardrobe/wording.ts';
import { aloneElsewhere } from '../other-shops.ts';
import { type GarmentPictures, garmentPicture } from '../product/garment-pictures.ts';
import type { Product } from '../product/product-types.ts';
import { toItem } from '../product/to-item.ts';
import { changeDraft, failDraft, orNullWhenNotKept, READY } from './drafts.ts';
import { showWorn } from './lift-job.ts';

interface Page {
  html?: string;
  /** the same product at other shops, when a search has found them already */
  others?: Product[];
}

export async function applyProduct(
  dresser: Dresser,
  draftId: string,
  product: Product,
  { html, others }: Page = {},
) {
  const draft = dresser.store.get('draft', draftId);
  if (!draft) {
    return;
  }
  if (unkept(product.name) && !draft.item.type) {
    failDraft(dresser, draftId, NOT_KEPT);
    return;
  }
  const item = await applyFacts(dresser, draft, product, html);
  const hasOwnPhoto = !!item.photos?.front;
  // both take a few seconds, and the pictures are compared with the words of the shop
  const naming = wordDraft(dresser, draftId);
  const pictures = await picturesFor(dresser, product, item, others);
  await naming;
  const shop = item.photos?.shop ?? pictures?.photos.shop;
  const current = pictures
    ? addPictures(dresser, draftId, pictures, hasOwnPhoto)
    : dresser.store.get('draft', draftId);
  if (!current) {
    return;
  }
  if (shop && (!current.item.type || !current.item.colour)) {
    changeDraft(dresser, draftId, { step: 'Looking at the picture' });
    const seen = await identify(dresser, current).catch(orNullWhenNotKept);
    if (!seen) {
      failDraft(dresser, draftId, NOT_KEPT);
      return;
    }
    changeDraft(dresser, draftId, seen);
  }
  if (pictures?.lift) {
    // a photo of one's own is there to show, so nothing has to be made
    showWorn(dresser, draftId, pictures, hasOwnPhoto ? 'done' : 'busy', !!others);
  } else if (shop) {
    changeDraft(dresser, draftId, { step: 'Cutting out the picture' });
    dresser.jobs.add('draft.cut', { draft: draftId, shop });
  } else {
    changeDraft(dresser, draftId, READY);
  }
}

/** Everything but the pictures. Gives the item as it is with them. */
async function applyFacts(dresser: Dresser, draft: Draft, product: Product, html?: string) {
  const { item, unsure } = toItem(product, draft.item);
  const doubts = labelDoubts(draft, item, product, unsure);
  const notes = [...(doubts.notes ?? [])];
  if (product.how === 'search') {
    notes.push(
      `${product.shop} does not let this server in, so these facts come from a web search.`,
    );
  }
  const fit = await fitOnPage(html, item);
  if (fit && !item.fit) {
    item.fit = fit;
    item.src = { ...item.src, fit: 'shop' };
  }
  const sizes = [...new Set(product.sizes.map(({ size }) => size))];
  changeDraft(dresser, draft.id, {
    item,
    unsure: doubts.unsure,
    candidates: undefined,
    step: 'Getting the picture',
    ...(product.sizes.length > 1 && { sizes }),
    notes: notes.length ? notes : undefined,
  });
  return item;
}

/** What the garment measures in its size, when the page has a chart of that. */
export async function fitOnPage(html: string | undefined, item: Partial<Item>) {
  if (!html || !item.type || !item.size) {
    return;
  }
  const chart = await apart('chart', html, item.type, item.size, true).catch(() => null);
  return chart?.kind === 'garment' ? chart.fit : undefined;
}

/** Null when it has a shop picture already, or when the page only shows another colour than the photo of one's own. */
async function picturesFor(
  dresser: Dresser,
  product: Product,
  item: Partial<Item>,
  others?: Product[],
): Promise<GarmentPictures | null> {
  const about = {
    name: item.name,
    type: item.type,
    colour: item.src?.colour === 'guess' ? undefined : item.colour,
  };
  const isOtherColour =
    !!item.photos?.front &&
    !product.colours?.length &&
    isSameColour(about.colour, product.colour) === false;
  if (item.photos?.shop || isOtherColour) {
    return null;
  }
  const pictures = await garmentPicture(dresser, product, about);
  if (pictures?.lift && others?.length) {
    const alone = await aloneElsewhere(dresser, others, about);
    return alone ? { photos: { shop: alone } } : pictures;
  }
  return pictures;
}

const addPictures = (
  dresser: Dresser,
  draftId: string,
  pictures: GarmentPictures,
  hasOwnPhoto: boolean,
) =>
  changeDraft(dresser, draftId, ({ item }) => ({
    item: {
      ...item,
      photos: {
        ...item.photos,
        ...pictures.photos,
        // the shop's picture before one's own, unless somebody is wearing it
        ...(hasOwnPhoto && !pictures.lift && { shown: 'shop' as const }),
      },
    },
  }));
