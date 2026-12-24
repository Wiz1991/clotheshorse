// A plan of the day in the panel: when it is, what is in the way of it, and its pieces.
import type { Planned } from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { tryOn } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able, wornNote } from '../../lib/words.ts';
import { openAssistant } from '../assistant/assistant-store.ts';
import { LookPieces } from '../wardrobe/LookPieces.tsx';
import { PackedForTrip } from './PackedForTrip.tsx';
import { PlanNeeds, UrgentText } from './PlanNeeds.tsx';
import { PlanTime } from './PlanTime.tsx';
import { getPlanState, type PlanState } from './plan-state.ts';
import { describeWashBy, isDueSoon } from './plan-words.ts';
import { type DayOutfit, isToday } from './week.ts';

/** After so many other outfits it starts again with the best one. */
const MOST_SHUFFLES = 50;

/** Under a piece: what is in the way of wearing it, else how often it was worn. */
function describePiece(item: Item, planState: PlanState, clash: Planned['clash'], state: State) {
  const by = planState.washBy.get(item.id);
  if (by !== undefined) {
    const text = describeWashBy(item, by);
    return isDueSoon(by, state.now) ? <UrgentText>{text}</UrgentText> : text;
  }
  if (clash?.item.id === item.id) {
    const { title } = clash.with;
    return <UrgentText>{title ? `Worn for ${title}` : 'Worn today'}</UrgentText>;
  }
  return planState.gone.has(item.id) ? <UrgentText>Not ready</UrgentText> : wornNote(item, state);
}

function usePlanActions(outfit: DayOutfit, { plan }: Planned) {
  const { act } = useApp();
  const url = `/api/plans/${encodeURIComponent(plan.id)}`;
  const isCalendar = plan.source === 'calendar';
  const skipped = plan.skip ?? 0;
  return {
    isCalendar,
    change: (ids: string[]) => act('PATCH', url, { ids }, 'Saved'),
    shuffle: () => {
      const skip = skipped >= MOST_SHUFFLES ? 0 : skipped + 1;
      return act('PATCH', url, plan.ids?.length ? { ids: null } : { skip }, 'Changed');
    },
    wear: () => {
      const ids = outfit.items.map(item => item.id);
      return act('POST', '/api/wear', { ids, occ: plan.occ, planId: plan.id }, 'Wearing');
    },
    remove: () => act('DELETE', url, undefined, isCalendar ? 'Hidden' : 'Removed'),
  };
}

export interface PlannedOutfitProps {
  outfit: DayOutfit;
  planned: Planned;
  /** Changes one piece, or without one all of them. */
  onSwap: (item?: Item) => void;
  /** Out of the way of the assistant. */
  onLeave: () => void;
}
export function PlannedOutfit({ outfit, planned, onSwap, onLeave }: PlannedOutfitProps) {
  const { s: state } = useApp();
  const { plan, away, clash, gave } = planned;
  const { items } = outfit;
  const planState = getPlanState(planned, state);
  const { canShuffle, washBy, gone, better, first } = planState;
  const actions = usePlanActions(outfit, planned);
  const isReady = items.length > 0 && !washBy.size && !gone.size;
  const isGivenAway = gave && !items.includes(gave.item) && !better && !first;
  const change = () => {
    onLeave();
    openAssistant({ about: plan.id });
  };
  return (
    <>
      <div className="grid gap-2">
        <PlanTime plan={plan} />
        {plan.place && <p className="text-sm text-muted-foreground">{plan.place}</p>}
        <PackedForTrip planned={planned} />
        <PlanNeeds planState={planState} onChange={actions.change} />
        {isReady && isToday(plan.at, state.now) && (
          <Button onClick={actions.wear}>
            <Icon name="ok" />
            Wear now
          </Button>
        )}
        <div className="flex gap-2 *:flex-1">
          {canShuffle && (
            <Button variant="outline" onClick={actions.shuffle}>
              <Icon name="refresh" size={18} />
              Different outfit
            </Button>
          )}
          <Button
            variant="outline"
            className={canShuffle ? 'flex-none!' : ''}
            onClick={actions.remove}
          >
            <Icon name={actions.isCalendar ? 'hide' : 'trash'} size={18} />
            {actions.isCalendar ? 'Hide' : 'Remove'}
          </Button>
        </div>
        <div className="flex gap-2 *:flex-1">
          {able(state, 'tryon') && items.length > 0 && (
            <Button asChild variant="outline">
              <a href={tryOn(items)}>
                <Icon name="person" size={18} />
                Try on
              </a>
            </Button>
          )}
          <Button variant="outline" onClick={change}>
            <Icon name="edit" size={18} />
            Change
          </Button>
        </div>
      </div>
      {items.length ? (
        <LookPieces
          items={items}
          describe={item => describePiece(item, planState, clash, state)}
          isFaded={item => gone.has(item.id)}
          onSwap={away ? undefined : onSwap}
        />
      ) : (
        <Button variant="outline" onClick={() => onSwap()}>
          Choose items
        </Button>
      )}
      {isGivenAway && (
        <p className="text-[13px] text-muted-foreground">
          {gave.item.name} is for {gave.to.title}
        </p>
      )}
    </>
  );
}
