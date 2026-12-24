import { OCC } from '../../../../shared/logic.ts';
import type { ChatCard } from '../../../../shared/types.ts';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { statusText } from '../../lib/words.ts';
import { GarmentStrip } from '../planning/GarmentStrip.tsx';
import { NamedTile } from './CardParts.tsx';

/** Garments, each leading to its page. */
export function GarmentsCard({ ids }: { ids: string[] }) {
  const { s: state, byId } = useApp();
  const items = ids.flatMap(id => byId(id) ?? []);
  if (!items.length) {
    return null;
  }
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4 @xl:grid-cols-5">
      {items.map(item => (
        <li key={item.id}>
          <a href={linkToGarment(item)} className="block no-underline">
            <NamedTile item={item} note={statusText(item, state.settings) || item.colour} />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** One outfit for each style. */
export function LooksCard({ looks }: Pick<Extract<ChatCard, { kind: 'looks' }>, 'looks'>) {
  const { byId } = useApp();
  return (
    <ul className="divide-y rounded-lg border">
      {looks.map(({ style, ids }, index) => (
        <li key={index} className="grid gap-2 px-4 py-3">
          <span className="text-sm">{OCC[style].label}</span>
          <GarmentStrip items={ids.flatMap(id => byId(id) ?? [])} isRow />
        </li>
      ))}
    </ul>
  );
}
