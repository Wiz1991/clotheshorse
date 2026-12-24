// The numbers and the drawing behind a verdict. The same on the page of an owned piece and for something from a shop.
import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../components/ui/accordion.tsx';
import { findReference, type Judged } from '../../lib/fitcheck/index.ts';
import { useApp } from '../../lib/store.tsx';
import { ComparisonTable } from './ComparisonTable.tsx';
import { DressedFigure } from './DressedFigure.tsx';
import { FitTable } from './FitTable.tsx';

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
