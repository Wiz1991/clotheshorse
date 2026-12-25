import { useMemo, useState } from 'react';
import {
  type Avail,
  type Ctx,
  type Outfit,
  pieces,
  score,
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
import { describeAvailability, isDueSoon } from '../planning/plan-words.ts';
import { createSearch } from './garment-search.ts';
import { KIND_ORDER } from './kinds.ts';
import { GarmentFinder, PickBox, PickGrid } from './PickerParts.tsx';
import { useSave } from './use-save.ts';

// Putting an outfit together by hand: what can be put in, and what is still missing.

interface Choice {
  item: Item;
  availability: Avail;
}
type CheckAvailability = (item: Item) => Avail;

/** Ready ones first, then those that have to be washed. */
const RANK: Record<Avail['k'], number> = { yes: 0, wash: 1, no: 2 };

/** Put one piece in, and take out what cannot be worn with it. */
function putIn(outfit: Outfit, item: Item): Outfit {
  const place = slot(item);
  const next = { ...outfit, [place]: item };
  if (place === 'full') {
    delete next.top;
    delete next.bottom;
  }
  if (place === 'top' || place === 'bottom') {
    delete next.full;
  }
  return next;
}

function takeOut(outfit: Outfit, place: Slot): Outfit {
  const next = { ...outfit };
  delete next[place];
  return next;
}

function chooseFirstKind(outfit: Outfit): Slot {
  if (outfit.full) {
    return 'full';
  }
  return outfit.mid ? 'mid' : 'top';
}

/** Sports clothes only for sport, home clothes and nightwear never, but always what is in the outfit already. */
function listCandidates(items: Item[], start: Outfit, context: Ctx): Item[] {
  const startIds = pieces(start).map(piece => piece.id);
  return items.filter(item => {
    if (slot(item) === 'base') {
      return false;
    }
    const isForOccasion = !item.sport || context.occ === 'sporty' || slot(item) === 'shoes';
    return (!item.home && isForOccasion) || startIds.includes(item.id);
  });
}

/** The best match with the rest of the outfit first. */
function rankChoices(
  items: Item[],
  outfit: Outfit,
  context: Ctx,
  checkAvailability: CheckAvailability,
): Choice[] {
  return items
    .map(item => ({
      item,
      availability: checkAvailability(item),
      score: score(putIn(outfit, item), context),
    }))
    .sort(
      (one, other) =>
        RANK[one.availability.k] - RANK[other.availability.k] || other.score - one.score,
    );
}

/** The piece that is most in the way of wearing it. */
function findObstacle(items: Item[], checkAvailability: CheckAvailability) {
  const obstacles = items
    .map((item): Choice => ({ item, availability: checkAvailability(item) }))
    .filter(choice => choice.availability.k !== 'yes')
    .sort((one, other) => (one.availability.by ?? 0) - (other.availability.by ?? 0));
  return obstacles.at(0);
}

/** Not there at all, or it has to be washed very soon. */
const isUrgent = ({ k, by }: Avail, now: number) =>
  k === 'no' || (k === 'wash' && isDueSoon(by!, now));

const isWhole = (outfit: Outfit) => !!outfit.full || (!!upper(outfit) && !!outfit.bottom);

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

interface PiecePickerProps {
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
