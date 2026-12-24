import { useState } from 'react';
import { hasShopPicture } from '../../../../../shared/logic.ts';
import type { FlatLay, Item } from '../../../../../shared/types.ts';
import { useApp } from '../../../lib/store.tsx';
import { able as canDo } from '../../../lib/words.ts';
import { listViews } from '../garment-views.ts';

export type FlatLayStep = 'start' | 'working' | 'failed' | 'choose';

/** One that was chosen already is no question any more. */
function findStep(flatLay: FlatLay | undefined, item: Item): FlatLayStep {
  if (flatLay?.state === 'working' || flatLay?.state === 'failed') {
    return flatLay.state;
  }
  const media = flatLay?.candidates.map(candidate => candidate.media) ?? [];
  const isChosen = !!item.photos.flat && media.includes(item.photos.flat);
  return media.length && !isChosen ? 'choose' : 'start';
}

function scrollToPicture() {
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scrollTo({ top: 0, behavior: isCalm ? 'auto' : 'smooth' });
}

/** The newest flat lay of a garment, and what can be done with it. */
export function useFlatLay(item: Item) {
  const { s: state, act } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const photo = listViews(item).find(({ kind }) => kind === 'cut' || kind === 'front');
  const flatLay = state.flatlays
    .filter(({ itemId }) => itemId === item.id)
    .sort((one, other) => other.created - one.created)[0] as FlatLay | undefined;

  const make = async ({ thenShow }: { thenShow: boolean }) => {
    setIsBusy(true);
    const isStarted = await act('POST', `/api/items/${item.id}/flatlay`, {});
    setIsBusy(false);
    if (isStarted && thenShow) {
      scrollToPicture();
    }
  };
  /** Without a picture the photo stays the main one. */
  const choose = async (media: string | null) => {
    setIsBusy(true);
    const text = media ? 'Main picture changed' : `${photo?.name} kept`;
    await act('POST', `/api/flatlays/${flatLay?.id}/choose`, { media }, text);
    setIsBusy(false);
  };
  return {
    /** The real picture. Without one there is nothing to make a flat lay from. */
    photo,
    flatLay,
    step: findStep(flatLay, item),
    canMake: canDo(state, 'pictures') && !hasShopPicture(item),
    isBusy,
    make,
    choose,
    dismiss: () => act('DELETE', `/api/flatlays/${flatLay?.id}`),
  };
}
