// The numbers and the drawing behind a verdict. The same on the page of an owned piece and for something from a shop.
import type { ReactNode } from 'react';
import { useId, useMemo } from 'react';
import { ctxOf, type FitRow, type Outfit, outfits, slot, TYPES } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { type Body, type GarmentFit, type Slot, type State } from '../../../../shared/types.ts';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../components/ui/accordion.tsx';
import { StateIcon } from '../../components/ui/StateIcon.tsx';
import { cn } from '../../lib/cn.ts';
import { drawFigure, formatLength } from '../../lib/figure/index.ts';
import { describeDifference, findReference, type Judged } from '../../lib/fitcheck/index.ts';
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

interface DressedFigureProps {
  item: Item;
  rows: FitRow[];
}

/** A piece on the body of the person, to scale. */
function DressedFigure({ item, rows }: DressedFigureProps) {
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

const CELL = 'py-2.5 pr-2.5 text-left font-normal whitespace-nowrap';

interface ResultTableProps {
  caption?: ReactNode;
  columns: string[];
  children: ReactNode;
}

/** The numbers behind a verdict, one row for each part of the garment. */
const ResultTable = ({ caption, columns, children }: ResultTableProps) => (
  <table className="w-full border-y text-[13px] sm:text-sm">
    {caption}
    <thead>
      <tr className="border-b">
        {columns.map(title => (
          <th
            key={title}
            scope="col"
            className="py-2 pr-2.5 text-left font-normal text-muted-foreground last:pr-0"
          >
            {title}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="divide-y">{children}</tbody>
  </table>
);

const PartCell = ({ children }: { children: ReactNode }) => (
  <th scope="row" className={CELL}>
    {children}
  </th>
);

const ValueCell = ({ isNumber, children }: { isNumber?: boolean; children: ReactNode }) => (
  <td className={cn(CELL, isNumber && 'tabular-nums')}>{children}</td>
);

const ResultCell = ({ state, text }: { state: 'ok' | 'warn' | 'bad'; text: string }) => (
  <ValueCell>
    <span className="flex items-center gap-1">
      <StateIcon state={state} />
      {text}
    </span>
  </ValueCell>
);

interface Measure {
  onBody: (body: Body) => number | undefined;
  onGarment: (fit: GarmentFit) => number | undefined;
}

/** The same measure on the person and on the garment, both all the way round where that is how it is worn. */
const MEASURES: Record<string, Measure | undefined> = {
  Chest: { onBody: body => body.chest, onGarment: fit => fit.chest && fit.chest * 2 },
  Shoulders: { onBody: body => body.shoulder, onGarment: fit => fit.shoulder },
  Sleeves: { onBody: body => body.arm, onGarment: fit => fit.sleeve },
  Waist: { onBody: body => body.waist, onGarment: fit => fit.waist },
  Hips: { onBody: body => body.hip, onGarment: fit => fit.hip },
  Leg: { onBody: body => body.inseam, onGarment: fit => fit.inseam },
};

const isOff = (row: FitRow) => row.k === 'tight' || row.k === 'loose';

interface FitTableProps {
  judged: Judged;
  body: Body;
  /** The measurements of the garment. */
  fit?: GarmentFit;
}

/** The person beside the garment. */
function FitTable({ judged, body, fit }: FitTableProps) {
  const unit = useUnit();
  if (!judged.rows.length) {
    return null;
  }
  const format = (length?: number) => (length === undefined ? '' : formatLength(length, unit));
  const canBeTailored = judged.rows.some(row => isOff(row) && row.fix);
  const offState = judged.k === 'warn' ? 'warn' : 'bad';
  return (
    <ResultTable
      columns={['Part', 'You', 'Garment', 'Result', ...(canBeTailored ? ['Tailor'] : [])]}
    >
      {judged.rows.map(row => {
        const measure = MEASURES[row.part];
        return (
          <tr key={row.part}>
            <PartCell>{row.part}</PartCell>
            <ValueCell isNumber>{format(measure?.onBody(body))}</ValueCell>
            <ValueCell isNumber>{fit && format(measure?.onGarment(fit))}</ValueCell>
            <ResultCell state={isOff(row) ? offState : 'ok'} text={row.text} />
            {canBeTailored && (
              <td className="py-2.5 text-muted-foreground">{isOff(row) && row.fix}</td>
            )}
          </tr>
        );
      })}
    </ResultTable>
  );
}

const RESULTS = {
  same: { state: 'ok', text: 'Same' },
  noticeable: { state: 'warn', text: 'Slightly different' },
  size: { state: 'bad', text: 'A size apart' },
} as const;

/** The difference from the best-fitting piece. */
function ComparisonTable({ best, judged }: { best: Item; judged: Judged }) {
  const unit = useUnit();
  if (!judged.ref) {
    return null;
  }
  // with rows of its own the verdict has a title above this table already
  const isTitled = judged.rows.length > 0;
  const caption = (
    <caption className={isTitled ? 'sr-only' : 'pb-2 text-left text-[13px] text-muted-foreground'}>
      Compared with {best.name}
    </caption>
  );
  return (
    <ResultTable caption={caption} columns={['Part', 'Difference', 'Result']}>
      {judged.ref.rows.map(row => (
        <tr key={row.part}>
          <PartCell>{row.part}</PartCell>
          <ValueCell>{describeDifference(row, unit)}</ValueCell>
          <ResultCell {...RESULTS[row.k]} />
        </tr>
      ))}
    </ResultTable>
  );
}

/** A closed line that opens to what few people want. Stands in an `Accordion`. */
export const FoldedSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <AccordionItem value={title} className="border-b!">
    <AccordionTrigger className="items-center py-3 font-normal hover:no-underline">
      {title}
    </AccordionTrigger>
    <AccordionContent className="grid gap-4">{children}</AccordionContent>
  </AccordionItem>
);

/** The numbers, and the two closed details under them. */
export function FitDetails({ item, judged }: { item: Item; judged: Judged }) {
  const { s: state } = useApp();
  const best = findReference(state, item);
  const comparison = best && judged.ref && <ComparisonTable best={best} judged={judged} />;
  const hasNumbers = judged.rows.length > 0;
  return (
    <>
      {hasNumbers ? (
        <FitTable judged={judged} body={state.settings.body} fit={item.fit} />
      ) : (
        comparison
      )}
      <Accordion type="multiple" className="border-t">
        {hasNumbers && comparison && (
          <FoldedSection title={`Compared with ${best.name}`}>{comparison}</FoldedSection>
        )}
        <FoldedSection title="Drawing">
          <DressedFigure item={item} rows={judged.rows} />
        </FoldedSection>
      </Accordion>
    </>
  );
}
