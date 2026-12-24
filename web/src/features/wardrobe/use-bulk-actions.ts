// What can be done with several pieces at once.
import type { Item } from '../../../../shared/types.ts';
import type { IconName } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { n as count } from '../../lib/words.ts';

export interface BulkAction {
  icon: IconName;
  label: string;
  isPossible: boolean;
  run: () => void;
}
export interface TagChange {
  tag?: string;
  untag?: string;
}

const isInWash = (item: Item) => item.status === 'basket' || item.status === 'washing';
const isGone = (item: Item) => item.status === 'away' || item.status === 'repair';
const listIds = (items: Item[]) => items.map(item => item.id);

/** `stop` is called when something was done, `openTags` asks for the tag. */
export function useBulkActions(chosen: Item[], stop: () => void, openTags: () => void) {
  const { act } = useApp();
  const ids = listIds(chosen);
  const hasAny = chosen.length > 0;
  const send = async (url: string, body: object, toast: string) => {
    if (await act('POST', url, body, toast)) {
      stop();
    }
  };
  const change = (body: object, toast: string) => send('/api/items/bulk', { ids, ...body }, toast);

  const isAllHome = hasAny && chosen.every(item => !!item.home);
  const isAllAway = hasAny && chosen.every(isGone);
  const awayWord = isAllAway ? 'Back' : 'Away';
  const dirty = chosen.filter(item => isInWash(item) || item.wears > 0);
  const toWash = chosen.filter(item => !isInWash(item));

  const moveToLaundry = () =>
    send(
      '/api/laundry/basket',
      { ids: listIds(toWash), on: true },
      `${count(toWash.length, 'item')} in laundry`,
    );
  const markClean = () =>
    send('/api/laundry/dry', { ids: listIds(dirty) }, `${count(dirty.length, 'item')} clean`);
  const switchHome = () => change({ set: { home: !isAllHome } }, 'Saved');
  const switchAway = () => change({ set: { status: isAllAway ? 'ready' : 'away' } }, awayWord);
  const remove = () => change({ remove: true }, `${count(ids.length, 'item')} deleted`);

  const mainActions: BulkAction[] = [
    { icon: 'basket', label: 'Laundry', isPossible: toWash.length > 0, run: moveToLaundry },
    { icon: 'ok', label: 'Clean', isPossible: dirty.length > 0, run: markClean },
  ];
  const homeWord = isAllHome ? 'Not home' : 'At home';
  const moreActions: BulkAction[] = [
    { icon: 'home', label: homeWord, isPossible: hasAny, run: switchHome },
    { icon: 'out', label: awayWord, isPossible: hasAny, run: switchAway },
    { icon: 'tag', label: 'Tag', isPossible: hasAny, run: openTags },
    { icon: 'trash', label: 'Delete', isPossible: hasAny, run: remove },
  ];
  return {
    mainActions,
    moreActions,
    changeTag: (tagChange: TagChange, toast: string) => change(tagChange, toast),
  };
}
