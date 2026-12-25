import type { Item, ItemPhotos } from '../../../../shared/types.ts';

/** One of the pictures of a garment. */
export interface GarmentView {
  /** `flat`, `cut`, `front`, `back`, `texture`, `label`, `shop`, or `more0` and on. */
  kind: string;
  /** Of the picture on the server. */
  id: string;
  name: string;
  /** It has a background, so it can fill its box. */
  hasBackground: boolean;
  /** Set when the wardrobe can show it as the main picture. */
  shownAs?: ItemPhotos['shown'];
}

/** Every picture there is, the main ones first. */
export function listViews({ photos }: Pick<Item, 'photos'>): GarmentView[] {
  const views: (Omit<GarmentView, 'id'> & { id?: string })[] = [
    { kind: 'flat', id: photos.flat, name: 'Flat lay', hasBackground: false, shownAs: 'flat' },
    { kind: 'cut', id: photos.cut, name: 'Cut-out', hasBackground: false, shownAs: 'cut' },
    { kind: 'front', id: photos.front, name: 'Photo', hasBackground: true, shownAs: 'front' },
    { kind: 'back', id: photos.back, name: 'Back', hasBackground: true },
    { kind: 'texture', id: photos.texture, name: 'Close-up', hasBackground: true },
    { kind: 'label', id: photos.label, name: 'Label', hasBackground: true },
    ...(photos.labelMore ?? []).map((id, index) => ({
      kind: `label${index + 2}`,
      id,
      name: `Label ${index + 2}`,
      hasBackground: true,
    })),
    { kind: 'shop', id: photos.shop, name: 'Shop', hasBackground: true, shownAs: 'shop' },
    ...(photos.more ?? []).map((id, index) => ({
      kind: `more${index}`,
      id,
      name: `${photos.worn ? 'Shop' : 'Photo'} ${index + 2}`,
      hasBackground: true,
    })),
  ];
  return views.filter((view): view is GarmentView => !!view.id);
}
