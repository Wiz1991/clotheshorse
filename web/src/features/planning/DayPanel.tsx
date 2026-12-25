// One day of the week: a button for each outfit of it, and below that what belongs to the one that is chosen.

import { useState } from 'react';
import {
  availFor,
  ctxOf,
  OCC,
  OCCASIONS,
  outfitOf,
  slot,
  weatherAt,
} from '../../../../shared/logic.ts';
import type { Item, Plan } from '../../../../shared/types.ts';
import { type Occasion } from '../../../../shared/types.ts';
import { SidePanel } from '../../components/SidePanel.tsx';
import { STYLE_ICONS } from '../../components/stage/style-icons.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { time, wornNote } from '../../lib/words.ts';
import { LookBody } from '../wardrobe/LookPanel.tsx';
import { LookPieces } from '../wardrobe/LookPieces.tsx';
import { PiecePicker } from '../wardrobe/PiecePicker.tsx';
import { PlannedOutfit } from './PlannedOutfit.tsx';
import { formatWeather } from './plan-words.ts';
import { chooseTimeFor, type DayOutfit, isSameDay, isToday } from './week.ts';

interface NewOutfitProps {
  day: number;
  /** The day has one already. */
  hasOutfit: boolean;
  onAdded: (planId: string) => void;
}

/** A new outfit starts with a style. The clothes for it are picked at once and can be changed after that. */
function NewOutfit({ day, hasOutfit, onAdded }: NewOutfitProps) {
  const { s: state, act } = useApp();
  const addPlan = async (occasion: Occasion) => {
    const at = chooseTimeFor(day, Date.now(), hasOutfit);
    const plan = { title: OCC[occasion].label, occ: occasion, at };
    const answer = await act<Plan>('POST', '/api/plans', plan, 'Planned');
    if (answer?.data) {
      onAdded(answer.data.id);
    }
  };
  const styles = OCCASIONS.map(occasion => {
    const StyleIcon = STYLE_ICONS[occasion];
    return (
      <Button
        key={occasion}
        variant="outline"
        className="justify-start font-normal"
        onClick={() => addPlan(occasion)}
      >
        <StyleIcon size={20} />
        {OCC[occasion].label}
      </Button>
    );
  });
  return (
    <div className="grid gap-2">
      <h3 className="text-sm text-muted-foreground">What do you want to wear?</h3>
      {state.items.length ? (
        styles
      ) : (
        <Button asChild>
          <a href="#add">
            <Icon name="plus" />
            Add clothes
          </a>
        </Button>
      )}
    </div>
  );
}

interface OutfitTabsProps {
  outfits: DayOutfit[];
  open?: DayOutfit;
  isAdding: boolean;
  /** Left out where nothing can be added. */
  onAdd?: () => void;
  onShow: (key: string) => void;
}

/** Which outfit of the day, and a plus for one more. */
function OutfitTabs({ outfits, open, isAdding, onAdd, onShow }: OutfitTabsProps) {
  if (!outfits.length) {
    return null;
  }
  return (
    <div role="group" aria-label="Outfits" className="flex flex-wrap gap-1.5">
      {outfits.map(outfit => {
        const isShown = outfit === open && !isAdding;
        return (
          <Button
            key={outfit.key}
            variant={isShown ? 'default' : 'outline'}
            className="max-w-full font-normal"
            aria-pressed={isShown}
            onClick={() => onShow(outfit.key)}
          >
            <span className="truncate">{outfit.title}</span>
            {outfit.at !== undefined && <span className="opacity-75">{time(outfit.at)}</span>}
          </Button>
        );
      })}
      {onAdd && (
        <IconButton
          icon="plus"
          label="Add outfit"
          iconSize={18}
          variant={isAdding ? 'default' : 'outline'}
          aria-pressed={isAdding}
          onClick={onAdd}
        />
      )}
    </div>
  );
}

/** Events from the calendar that somebody hid on this day, to bring back. */
function HiddenPlans({ plans }: { plans: Plan[] }) {
  const { act } = useApp();
  const show = (plan: Plan) =>
    act('PATCH', `/api/plans/${encodeURIComponent(plan.id)}`, { hidden: false }, 'Shown');
  return (
    <section aria-label="Hidden" className="border-t pt-3">
      <h3 className="text-sm text-muted-foreground">Hidden</h3>
      <MovingList>
        {plans.map(plan => (
          <li key={plan.id} className="flex min-h-11 items-center justify-between gap-3 text-sm">
            <span className="truncate">
              {plan.title} {time(plan.at)}
            </span>
            <Button
              variant="outline"
              size="sm"
              aria-label={`Show ${plan.title}`}
              onClick={() => show(plan)}
            >
              Show
            </Button>
          </li>
        ))}
      </MovingList>
    </section>
  );
}

/** What is on now is changed on Today, and a day away on the page of the trip. */
function OutfitElsewhere({ outfit }: { outfit: DayOutfit }) {
  const { s: state } = useApp();
  const isTrip = outfit.kind === 'trip';
  return (
    <>
      <Button asChild variant="outline">
        <a href={isTrip ? `#trip-${encodeURIComponent(outfit.tripId!)}` : '#today'}>
          <Icon name={isTrip ? 'luggage' : 'today'} size={18} />
          {isTrip ? 'Trip' : 'Today'}
        </a>
      </Button>
      <LookPieces items={outfit.items} describe={item => wornNote(item, state)} />
    </>
  );
}

interface OpenOutfitProps {
  outfit?: DayOutfit;
  close: () => void;
  onSwap: (item?: Item) => void;
  onLeave: () => void;
}
function OpenOutfit({ outfit, close, onSwap, onLeave }: OpenOutfitProps) {
  if (!outfit) {
    return <EmptyState title="Nothing worn outside" drawing="folded" />;
  }
  if (outfit.kind === 'plan') {
    return (
      <PlannedOutfit
        key={outfit.key}
        outfit={outfit}
        planned={outfit.planned!}
        onSwap={onSwap}
        onLeave={onLeave}
      />
    );
  }
  if (outfit.kind === 'past' || outfit.kind === 'earlier') {
    const look = { items: outfit.items, occ: outfit.occ };
    return <LookBody key={outfit.key} look={look} close={close} />;
  }
  return <OutfitElsewhere outfit={outfit} />;
}

interface PlanPickerProps {
  outfit: DayOutfit;
  plan: Plan;
  /** The piece that was tapped. */
  item?: Item;
  close: () => void;
}
function PlanPicker({ outfit, plan, item, close }: PlanPickerProps) {
  const { s: state, act } = useApp();
  const url = `/api/plans/${encodeURIComponent(plan.id)}`;
  return (
    <PiecePicker
      title={outfit.title}
      start={outfitOf(outfit.items)}
      firstKind={item && slot(item)}
      context={ctxOf(state, plan.occ, Math.max(plan.at, state.now), plan)}
      checkAvailability={availFor(state, plan.at, plan.id)}
      close={close}
      onSave={ids => act('PATCH', url, { ids }, 'Saved')}
    />
  );
}

interface DayPanelProps {
  day: number;
  title: string;
  outfits: DayOutfit[];
  open?: DayOutfit;
  onChoose: (key: string) => void;
  close: () => void;
  /** Opened to add one. */
  startsAdding?: boolean;
}
export function DayPanel(props: DayPanelProps) {
  const { day, title, outfits, open, onChoose, close, startsAdding } = props;
  const { s: state } = useApp();
  const isWide = useWide();
  const [wantsToAdd, setWantsToAdd] = useState(!!startsAdding);
  const [swapping, setSwapping] = useState<{ item?: Item } | null>(null);
  const isPast = day < state.now && !isToday(day, state.now);
  const isAdding = !isPast && (wantsToAdd || !open);
  const weather = weatherAt(state, open?.at ?? day);
  const hidden = state.plans.filter(plan => plan.hidden && isSameDay(plan.at, day));
  const show = (key: string) => {
    setWantsToAdd(false);
    setSwapping(null);
    onChoose(key);
  };
  const plan = open?.planned?.plan;
  const picker = swapping && plan && (
    <PlanPicker outfit={open} plan={plan} item={swapping.item} close={() => setSwapping(null)} />
  );
  // one sheet at a time on a phone
  if (picker && !isWide) {
    return picker;
  }
  const temperature = !isPast && weather.known && (
    <span className="mr-auto text-sm text-muted-foreground">{formatWeather(weather)}</span>
  );
  return (
    <>
      <SidePanel title={title} close={close} link={temperature}>
        <OutfitTabs
          outfits={outfits}
          open={open}
          isAdding={isAdding}
          onAdd={isPast ? undefined : () => setWantsToAdd(!isAdding)}
          onShow={show}
        />
        {isAdding ? (
          <NewOutfit day={day} hasOutfit={outfits.length > 0} onAdded={show} />
        ) : (
          <OpenOutfit
            outfit={open}
            close={close}
            onSwap={item => setSwapping({ item })}
            onLeave={() => {
              if (!isWide) {
                close();
              }
            }}
          />
        )}
        {hidden.length > 0 && <HiddenPlans plans={hidden} />}
      </SidePanel>
      {picker}
    </>
  );
}
