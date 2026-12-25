import { OCC } from '../../../../shared/logic.ts';
import type { Outing } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { time } from '../../lib/words.ts';
import { NextPlan } from './NextPlan.tsx';
import { NEXT_NAME, NextRow } from './NextRow.tsx';
import { NextWash } from './NextWash.tsx';
import { listToPutAway } from './use-sorting.ts';
import type { Today } from './use-today.ts';

/** What comes next: clothes to put away, one load and one plan. */
export const NextList = ({ today, isWide }: { today: Today; isWide?: boolean }) => (
  <MovingList
    className={cn('divide-y border-b empty:hidden', !isWide && 'border-t')}
    aria-label="Next"
  >
    {today.left.map(outing => (
      <OutfitToPutAway key={outing.id} outing={outing} onOpen={() => today.openBackHome(outing)} />
    ))}
    <NextWash coming={today.suggestion.coming} />
    <NextPlan coming={today.suggestion.coming} shownId={today.shownPlanId} />
  </MovingList>
);

/** An outfit that was changed for another one outside: it waits for one tap, or for the night. */
function OutfitToPutAway({ outing, onOpen }: { outing: Outing; onOpen: () => void }) {
  const { s: state, byId } = useApp();
  const items = listToPutAway(outing, state.day)
    .map(byId)
    .filter(item => !!item);
  const words = (
    <>
      <span className={NEXT_NAME}>{OCC[outing.occ].label}</span>
      <span className="text-muted-foreground">
        {time(outing.at)} – {time(outing.end!)}
      </span>
    </>
  );
  return (
    <li className="py-4">
      <NextRow words={words} items={items}>
        <Button variant="outline" onClick={onOpen}>
          <Icon name="ok" />
          Put away
        </Button>
      </NextRow>
    </li>
  );
}
