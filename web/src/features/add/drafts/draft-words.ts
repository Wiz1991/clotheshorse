import { cap, shortName } from '../../../../../shared/logic.ts';
import type { Draft, Item } from '../../../../../shared/types.ts';
import type { IconName } from '../../../components/ui/Icon.tsx';
import { date } from '../../../lib/words.ts';

export const SOURCE_ICONS: Record<Draft['from'], IconName> = {
  photos: 'camera',
  code: 'code',
  link: 'link',
  mail: 'mail',
  receipt: 'receipt',
};

const SOURCE_NAMES: Record<Draft['from'], string> = {
  photos: 'Photo',
  code: 'Barcode',
  link: 'Shop link',
  mail: 'Order email',
  receipt: 'Receipt',
};

/** The name it gets when nobody types one. */
export const suggestName = (item: Partial<Item>) => (item.type ? cap(shortName(item as Item)) : '');

/** Where it comes from: "2 photos", "Order email, Zara, 12 Dec". */
export function describeSource(draft: Draft, item: Partial<Item>) {
  if (draft.from === 'photos') {
    const { front, back, texture, label, labelMore = [], more = [], worn } = item.photos ?? {};
    // the shop's pictures are not the person's
    const others = worn ? labelMore : [...labelMore, ...more];
    const count = [front, back, texture, label, ...others].filter(Boolean).length;
    return count > 1 ? `${count} photos` : 'Photo';
  }
  const shop = item.store ?? item.brand;
  const ordered = draft.orderedAt && date(draft.orderedAt);
  return [SOURCE_NAMES[draft.from], shop, ordered].filter(Boolean).join(', ');
}

export const linkToReview = (draftId: string) => `#add-review-${encodeURIComponent(draftId)}`;

/** What waits for a person, oldest first: the order stays put while the list gets shorter. */
export const listWaiting = (drafts: Draft[]) =>
  drafts
    .filter(draft => draft.state !== 'working')
    .sort((a, b) => a.created - b.created || a.id.localeCompare(b.id));
