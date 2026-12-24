// Try-ons made before, as small pictures. Used by Try on and by the photos under You.
import { useMemo, type ReactNode } from 'react';
import { outfitName, slot, type Outfit } from '../../../shared/logic.ts';
import type { Item, State, TryOn } from '../../../shared/types.ts';
import { useApp } from '../lib/store.tsx';
import { date } from '../lib/words.ts';
import { Icon, mediaUrl } from './kit.tsx';

export const asOutfit = (items: Item[]): Outfit => Object.fromEntries(items.map(item => [slot(item), item]));
export const nameOf = (items: Item[]) => items.length === 1 ? items[0].name : outfitName(asOutfit(items));
export const byIds = (state: State, ids: string[]) => ids.flatMap(id => state.items.find(item => item.id === id) ?? []);
/** Without the ones of things from a shop, which stand with that thing. The newest first. */
export const ownTryOns = (state: State) => state.tryons.filter(tried => !tried.deal).sort((a, b) => b.created - a.created);
/** One small picture for each try-on, the newest first. */
export function TriedOn({ tried, isChosen, className, children }: { tried: TryOn; isChosen?: boolean; className: string; children?: ReactNode }) {
  const { s } = useApp();
  const name = useMemo(() => { const items = byIds(s, tried.ids); return items.length ? nameOf(items) : 'Outfit'; }, [s.items, tried.ids]);
  return <><span className={'mb-1.5 grid place-items-center overflow-hidden bg-tile text-neutral-600 ' + className + (isChosen ? ' outline-2 outline-offset-2 outline-foreground' : '')}>{tried.state === 'ready' && tried.media ? <img src={mediaUrl(tried.media, 480)} alt="" loading="lazy" className="size-full object-cover object-top" /> : <Icon k={tried.state === 'failed' ? 'warn' : 'more'} size={18} />}</span><span className="block truncate text-[13px]">{name}</span><span className="block text-xs text-muted-foreground">{date(tried.created)}</span>{children}</>;
}
