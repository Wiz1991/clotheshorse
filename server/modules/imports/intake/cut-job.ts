// Job draft.cut: the garment without its background.
import { cap } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import type { GarmentColour } from '../../capture/colour.ts';
import { shade } from '../../capture/shade.ts';
import { cutShop } from '../product/garment-pictures.ts';
import { changeDraft, READY } from './drafts.ts';

/** The draft may have become an item in the meantime. */
export async function runCut(
  dresser: Dresser,
  { draft: draftId, shop }: { draft: string; shop: string },
) {
  const { store, media } = dresser;
  if (!media.row(shop)) {
    changeDraft(dresser, draftId, READY);
    return;
  }
  const { cut, colour } = await cutShop(dresser, shop);
  const item = store.all('item').find(one => one.photos.shop === shop);
  if (store.get('draft', draftId)) {
    changeDraft(dresser, draftId, draft => ({
      ...(draft.state === 'working' ? READY : {}),
      item: withCutOut(draft.item, cut, colour),
    }));
  } else if (item && !item.photos.cut && cut) {
    store.change(() =>
      store.put('item', { ...withCutOut(item, cut, colour), updated: Date.now() }),
    );
  }
}

/** The item with its cut-out and what that shows of the colour. A colour that somebody named stays. */
function withCutOut<Some extends Partial<Item>>(
  item: Some,
  cut?: string,
  colour?: GarmentColour,
): Some {
  return {
    ...item,
    ...(cut && { photos: { ...item.photos, cut } }),
    ...(colour && coloursFrom(colour, item)),
  };
}

function coloursFrom(measured: GarmentColour, item: Partial<Item>): Partial<Item> {
  const isKnown = !!item.colour && item.src?.colour !== 'guess';
  const { hex, fits } = shade(isKnown ? item.colour : undefined, measured);
  const mayHavePattern = !item.pattern || item.pattern === 'plain';
  return {
    hex,
    ...(!isKnown && { colour: cap(measured.name), src: { ...item.src, colour: 'photo' } }),
    ...(fits && measured.pattern && mayHavePattern && { pattern: measured.pattern }),
  };
}
