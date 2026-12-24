import type { ItemPhotos } from '../../../shared/types.ts';

/** A picture is only made by AI when no real one will do: no shop picture of the garment alone, and no good cut-out of the photo. */
export function needsDrawing({ flat, shop, worn, cut, front, shown }: ItemPhotos): boolean {
  const hasShopPicture = !!shop && !worn;
  const hasGoodCut = !!cut && shown !== 'front';
  return !flat && !hasShopPicture && !hasGoodCut && !!(front || cut);
}
