import { useDeferredValue, useMemo } from 'react';
import { goesWith, type Match, matchLabel } from '../../../../shared/goes-with.ts';
import { OCC, pieces } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';
import type { Look } from './looks.ts';
import { MiniPicture } from './MiniPicture.tsx';

const MOST_PICTURES = 5;

const MatchText = ({ match }: { match: Match }) => (
  <span className="text-[13px] leading-[18px]">
    <span className="block text-sm group-hover:underline underline-offset-4">
      {OCC[match.style].label}
    </span>
    <span className="block text-muted-foreground">
      {match.timesWorn ? `Worn ${match.timesWorn}×` : 'New'}
    </span>
    {match.inLaundry.length > 0 && (
      <span className="block text-muted-foreground">{match.inLaundry.length} in laundry</span>
    )}
  </span>
);

function MatchRow({ match, onOpen }: { match: Match; onOpen: (look: Look) => void }) {
  const items = pieces(match.outfit);
  return (
    <li>
      <button
        type="button"
        aria-label={matchLabel(match)}
        onClick={() => onOpen({ items, occ: match.style })}
        className="group flex min-h-16 w-full items-center justify-between gap-3 py-1 text-left"
      >
        <MatchText match={match} />
        <span className="flex shrink-0 gap-1">
          {items.slice(0, MOST_PICTURES).map(item => (
            <span key={item.id} className="block h-13 w-10 bg-tile p-0.5 has-[.photo]:p-0 lg:w-11">
              <MiniPicture item={item} width={160} isFaded={match.inLaundry.includes(item.id)} />
            </span>
          ))}
        </span>
      </button>
    </li>
  );
}

interface GoesWithProps {
  item: Item;
  onOpen: (look: Look) => void;
}

/** Up to four outfits, really worn ones first. A tap opens the outfit. */
export function GoesWith({ item, onOpen }: GoesWithProps) {
  const { s: state } = useApp();
  // the outfits take a moment to work out, so the piece itself is drawn first
  const isReady = useDeferredValue(true, false);
  const matches = useMemo(
    () => (isReady ? goesWith(state, item) : []),
    [state.items, state.log, state.settings, item, isReady],
  );
  if (!matches.length) {
    return null;
  }
  return (
    <section aria-label="Goes with" className="border-t pt-4">
      <h2 className="mb-1 text-sm font-medium">Goes with</h2>
      <ul>
        {matches.map(match => (
          <MatchRow key={match.ids.join()} match={match} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
}
