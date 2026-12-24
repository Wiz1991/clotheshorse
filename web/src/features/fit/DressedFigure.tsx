import { useId, useMemo } from 'react';
import { ctxOf, type FitRow, type Outfit, outfits, slot, TYPES } from '../../../../shared/logic.ts';
import type { Item, Slot, State } from '../../../../shared/types.ts';
import { drawFigure } from '../../lib/figure/index.ts';
import type { Judged } from '../../lib/fitcheck/index.ts';
import { useApp } from '../../lib/store.tsx';
import { useUnit } from './use-unit.ts';

/** From this formality on, a piece is drawn with smart clothes. */
const SMART = 3.6;
const COOL_DAY = 9;
const MILD_DAY = 17;

/** The kinds that stay as they are when an outfit is made around a piece: the piece, and nothing over it. */
function lockAround(item: Item, kind: Slot) {
  const lock: Partial<Record<keyof Outfit, Item | null>> = { [kind]: item };
  if (kind !== 'outer') {
    lock.outer = null;
  }
  if (kind === 'top' || kind === 'full') {
    lock.mid = null;
  }
  return lock;
}

/** What to draw around a piece: the best outfit with it, without anything that would cover it. */
function dressAround(state: State, item: Item): Item[] {
  const kind = slot(item);
  const occasion = (item.f ?? TYPES[item.type].f) >= SMART ? 'smart' : 'casual';
  const own = state.items.filter(other => !other.home && !other.sport && other.status !== 'away');
  const clothes = own.some(other => other.id === item.id) ? own : [...own, item];
  const temp = kind === 'outer' || kind === 'mid' ? COOL_DAY : MILD_DAY;
  const context = { ...ctxOf(state, occasion), temp, rain: false };
  const best = outfits(clothes, context, { lock: lockAround(item, kind), n: 1 })[0];
  const outfit: Outfit = best?.o ?? { [kind]: item };
  const coversWaist = (other: Item) => kind === 'bottom' && slot(other) === 'mid' && !!outfit.top;
  return Object.values(outfit).filter(
    (other): other is Item => !!other && slot(other) !== 'extra' && !coversWaist(other),
  );
}

export interface DressedFigureProps {
  item: Item;
  rows: FitRow[];
}

/** A piece on the body of the person, to scale. */
export function DressedFigure({ item, rows }: DressedFigureProps) {
  const { s: state } = useApp();
  const { body, dept } = state.settings;
  const uid = useId();
  const unit = useUnit();
  const items = useMemo(() => dressAround(state, item), [state.items, item]);
  const drawing = useMemo(
    () => drawFigure(items, body, { uid, dept, rows, focus: item.id, unit }),
    [items, body, dept, rows, item.id, unit, uid],
  );
  return (
    <div className="max-w-md">
      <div
        className="grid place-items-center bg-tile py-4 [&>svg]:h-auto [&>svg]:max-h-[70vh] [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: drawing }}
      />
    </div>
  );
}
