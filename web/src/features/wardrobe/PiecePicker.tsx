import { useMemo, useState } from 'react';
import {
  type Avail,
  type Ctx,
  type Outfit,
  pieces,
  slot,
  upper,
} from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { SHEET_FOOTER } from '../planning/control-classes.ts';
import { GarmentStrip } from '../planning/GarmentStrip.tsx';
import { describeAvailability } from '../planning/plan-words.ts';
import { createSearch } from './garment-search.ts';
import { KIND_ORDER } from './kinds.ts';
import {
  type Choice,
  chooseFirstKind,
  findObstacle,
  isUrgent,
  isWhole,
  listCandidates,
  putIn,
  rankChoices,
  takeOut,
} from './outfit-draft.ts';
import { GarmentFinder, PickBox, PickGrid } from './PickerParts.tsx';
import { useSave } from './use-save.ts';

/** What is missing, or which piece cannot be worn just like that. Red when it cannot wait. */
function OutfitNote({ outfit, obstacle }: { outfit: Outfit; obstacle?: Choice }) {
  const { s: state } = useApp();
  const isReady = isWhole(outfit);
  const isCalm = isReady && !(obstacle && isUrgent(obstacle.availability, state.now));
  const missing = upper(outfit) ? 'Add trousers' : 'Add a top';
  return (
    <p
      className={cn(
        'flex min-w-0 items-baseline gap-2 text-[13px] empty:hidden max-sm:basis-full sm:order-1',
        isCalm ? 'text-muted-foreground' : 'text-destructive',
      )}
      aria-live="polite"
    >
      {!isReady && missing}
      {isReady && obstacle && (
        <>
          <span className="truncate text-foreground">{obstacle.item.name}</span>
          <span className="shrink-0">
            {describeAvailability(obstacle.availability, obstacle.item)}
          </span>
        </>
      )}
    </p>
  );
}

export interface PiecePickerProps {
  title: string;
  start: Outfit;
  /** The kind that is open first. */
  firstKind?: Slot;
  context: Ctx;
  checkAvailability: (item: Item) => Avail;
  onSave: (ids: string[]) => Promise<unknown>;
  close: () => void;
}

/** The pieces of one outfit, one per kind. Tapping a ticked piece takes it out again. */
export function PiecePicker({
  title,
  start,
  firstKind,
  context,
  checkAvailability,
  onSave,
  close,
}: PiecePickerProps) {
  const { s: state } = useApp();
  const [outfit, setOutfit] = useState(start);
  const [kind, setKind] = useState<Slot>(firstKind ?? chooseFirstKind(start));
  const [query, setQuery] = useState('');
  const chosen = pieces(outfit);
  const { isBusy, run: save } = useSave(() => onSave(chosen.map(item => item.id)), close);
  const candidates = useMemo(() => listCandidates(state.items, start, context), [state.items]);
  const isFound = createSearch(query);
  // worked out when a kind is opened: the boxes must not move under a finger
  const choices = useMemo(() => {
    const shown = candidates.filter(isFound ?? (item => slot(item) === kind));
    return rankChoices(shown, outfit, context, checkAvailability);
  }, [candidates, kind, query]);
  return (
    <Sheet title={title} close={close} isWide>
      <GarmentFinder
        query={query}
        onQuery={setQuery}
        kinds={KIND_ORDER.filter(other => candidates.some(item => slot(item) === other))}
        kind={isFound ? null : kind}
        onKind={setKind}
      />
      <PickGrid isEmpty={!choices.length}>
        {choices.map(({ item, availability }) => {
          const place = slot(item);
          const isOn = outfit[place]?.id === item.id;
          return (
            <PickBox
              key={item.id}
              item={item}
              isOn={isOn}
              isDisabled={availability.k === 'no' && !isOn}
              line={describeAvailability(availability, item)}
              isRed={isUrgent(availability, state.now)}
              onTap={() => setOutfit(isOn ? takeOut(outfit, place) : putIn(outfit, item))}
            />
          );
        })}
      </PickGrid>
      <div className={cn(SHEET_FOOTER, 'flex-wrap')}>
        <OutfitNote outfit={outfit} obstacle={findObstacle(chosen, checkAvailability)} />
        <GarmentStrip items={chosen} isRow className="mr-auto min-w-0 flex-1" />
        <Button variant="outline" className="order-2 max-sm:hidden" onClick={close}>
          Cancel
        </Button>
        <Button className="order-3" disabled={!isWhole(outfit) || isBusy} onClick={save}>
          Save
        </Button>
      </div>
    </Sheet>
  );
}
