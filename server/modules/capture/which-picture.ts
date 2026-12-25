import type { Item, ItemPhotos } from '../../../shared/types.ts';
import { hasPictures } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';

/** A garment the person photographed gets a product picture, unless the shop has one of the garment alone. */
export function needsDrawing({ flat, shop, worn, cut, front }: ItemPhotos): boolean {
  const hasShopPicture = !!shop && !worn;
  // without a photo of one's own the cut-out comes from the shop's picture, and lift.ts takes care of that
  const hasOwnPhoto = !!front || (!!cut && !shop);
  return !flat && !hasShopPicture && hasOwnPhoto;
}

export function drawIfNeeded({ store, jobs }: Dresser, { id, photos }: Item) {
  if (needsDrawing(photos) && store.settings().flatAuto && hasPictures()) {
    jobs.add('flatlay', { itemId: id }, { key: 'flatlay:' + id });
  }
}
