// A plan of the day in the panel: when it is, what is in the way of it, and its pieces.

import { type ReactNode } from 'react';
import type { Planned } from '../../../../shared/logic.ts';
import { OCC } from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';
import { type Plan, type Slot } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { tryOn } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able, soon, time, wornNote } from '../../lib/words.ts';
import { openAssistant } from '../assistant/assistant-store.ts';
import { LookPieces } from '../wardrobe/LookPieces.tsx';
import { getPlanState, type PlanState } from './plan-state.ts';
import { describeWashBy, isDueSoon, toTimeValue } from './plan-words.ts';
import { type DayOutfit, isToday } from './week.ts';

const NO_PIECE: Partial<Record<Slot, string>> = {
  top: 'No tops',
  bottom: 'No trousers',
  shoes: 'No shoes',
};

const UrgentText = ({ children }: { children: ReactNode }) => (
  <span className="text-destructive">{children}</span>
);
const Need = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-11 items-center justify-between gap-3 text-sm">{children}</div>
);
const SecondLine = ({ children }: { children: ReactNode }) => (
  <span className="block text-[13px] text-muted-foreground">{children}</span>
);
const NeedLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Button variant="outline" size="sm" href={href}>
    {children}
  </Button>
);

interface PlanNeedsProps {
  planState: PlanState;
  /** Wears these pieces instead. */
  onChange: (ids: string[]) => void;
}

/** What a plan still needs, in a line with one button. Nothing when all is well. */
function PlanNeeds({ planState, onChange }: PlanNeedsProps) {
  const { s: state } = useApp();
  const { first, washBy, nothingClean, missing, better } = planState;
  if (first) {
    const by = washBy.get(first.id)!;
    const text = describeWashBy(first, by);
    return (
      <Need>
        <p>
          {isDueSoon(by, state.now) ? <UrgentText>{text}</UrgentText> : text}
          <SecondLine>{first.name}</SecondLine>
        </p>
        <NeedLink href="#laundry">Laundry</NeedLink>
      </Need>
    );
  }
  if (nothingClean) {
    return (
      <Need>
        <UrgentText>Nothing clean</UrgentText>
        <NeedLink href="#laundry">Laundry</NeedLink>
      </Need>
    );
  }
  if (missing) {
    return (
      <Need>
        <span>{NO_PIECE[missing] ?? 'No outfit'}</span>
        <NeedLink href="#add">Add clothes</NeedLink>
      </Need>
    );
  }
  return better ? <BetterOutfit better={better} onChange={onChange} /> : null;
}

function BetterOutfit({
  better,
  onChange,
}: {
  better: NonNullable<PlanState['better']>;
  onChange: PlanNeedsProps['onChange'];
}) {
  const names = better.need.map(item => item.name).join(', ');
  return (
    <Need>
      <p>
        {names}
        <SecondLine>Better match, wash by {soon(better.by)}</SecondLine>
      </p>
      <Button
        variant="outline"
        size="sm"
        aria-label={`Use ${names}`}
        onClick={() => onChange(better.ids)}
      >
        Use
      </Button>
    </Need>
  );
}

/** When a plan starts. The time of an event from the calendar is changed in the calendar. */
function PlanTime({ plan }: { plan: Plan }) {
  const { act } = useApp();
  const save = (field: HTMLInputElement) => {
    if (!field.value) {
      // a plan always has a time, so an emptied field shows the saved one again
      field.value = toTimeValue(plan.at);
      return;
    }
    const [hour, minute] = field.value.split(':').map(Number);
    const at = new Date(plan.at).setHours(hour, minute, 0, 0);
    if (at !== plan.at) {
      act('PATCH', `/api/plans/${encodeURIComponent(plan.id)}`, { at }, 'Saved');
    }
  };
  return (
    <label className="flex min-h-11 items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">Time</span>
      {plan.source === 'calendar' ? (
        <span>{time(plan.at)}</span>
      ) : (
        <Input
          // a time that was saved elsewhere replaces the one in the field
          key={plan.at}
          type="time"
          required
          defaultValue={toTimeValue(plan.at)}
          className="h-11 w-34 pointer-fine:h-9"
          onBlur={event => save(event.target)}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            }
          }}
        />
      )}
    </label>
  );
}

/** For a plan on a day away. Changing the style of that day changes what is packed for it. */
function PackedForTrip({ planned }: { planned: Planned }) {
  const { act } = useApp();
  const { plan, away } = planned;
  if (!away) {
    return null;
  }
  const { trip, day } = away;
  const tripId = encodeURIComponent(trip.id);
  const getOccasion = (index: number) => trip.acts[index] ?? 'casual';
  const packForPlan = () => {
    const acts = Array.from({ length: trip.days }, (_, index) => getOccasion(index));
    acts[day] = plan.occ;
    // what was chosen by hand for the day was for the old style
    const { [day]: _, ...otherSwaps } = trip.swaps ?? {};
    const swaps = Object.keys(otherSwaps).length ? otherSwaps : null;
    return act('PATCH', `/api/trips/${tripId}`, { acts, swaps }, 'Saved');
  };
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
      <a href={`#trip-${tripId}`} className="hit underline underline-offset-4">
        Packed for {trip.place}
      </a>
      {getOccasion(day) !== plan.occ && (
        <Button variant="outline" size="sm" onClick={packForPlan}>
          Pack for {OCC[plan.occ].label.toLowerCase()}
        </Button>
      )}
    </div>
  );
}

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

interface PlannedOutfitProps {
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
            <Button variant="outline" href={tryOn(items)}>
              <Icon name="person" size={18} />
              Try on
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
