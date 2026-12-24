// What a garment is made of and how to wash it, with the usual care symbols and where the facts came from.
import type { ReactNode } from 'react';
import { CARE_RULES } from '../../../../shared/care-rules.ts';
import { cap, care } from '../../../../shared/logic.ts';
import type { Fibre, Item, Source } from '../../../../shared/types.ts';
import { careWords } from '../../lib/words.ts';
import { type CareStep, CareStepSign } from './CareSign.tsx';
import { PartHeading } from './GarmentSection.tsx';

const SOURCE_TEXT: Record<Source, string> = {
  label: 'From the label',
  shop: 'From the shop',
  order: 'From the order',
  receipt: 'From the receipt',
  photo: 'From the photo',
  you: '',
  guess: 'Estimated',
};

const describeSource = (source?: Source) => (source ? SOURCE_TEXT[source] : '');

/** `careWords` gives the words only. Washing always comes first. */
function findCareStep(words: string, index: number): CareStep {
  if (index === 0) {
    return 'wash';
  }
  if (/iron/i.test(words)) {
    return 'iron';
  }
  return /bleach/i.test(words) ? 'bleach' : 'dry';
}

const Materials = ({ fibres }: { fibres: Fibre[] }) => (
  <dl className="divide-y border-y">
    {[...fibres]
      .sort((a, b) => b.pct - a.pct)
      .map(({ fibre, pct }) => (
        <div key={fibre} className="flex min-h-9 items-center justify-between gap-4">
          <dt className="text-muted-foreground">{cap(fibre)}</dt>
          <dd>{pct}%</dd>
        </div>
      ))}
  </dl>
);

const CareSteps = ({ item }: { item: Item }) => (
  <ul className="divide-y border-y">
    {careWords(item).map((words, index) => (
      <li key={words} className="flex min-h-10 items-center gap-3">
        <CareStepSign step={findCareStep(words, index)} care={care(item)} />
        {cap(words)}
      </li>
    ))}
    {item.careRules?.map(rule => (
      <li key={rule} className="flex min-h-10 items-center pl-10">
        {CARE_RULES[rule]}
      </li>
    ))}
  </ul>
);

/** `children` stand under the care: what else there is to do about it. */
export function CareLabel({ item, children }: { item: Item; children?: ReactNode }) {
  const hasMaterials = item.comp.length > 0;
  const materialSource = describeSource(item.src.comp);
  const careSource = describeSource(item.care ? item.src.care : 'guess');
  // not said twice when both came from the same place
  const isSameSource = hasMaterials && careSource === materialSource;
  return (
    <section className="grid gap-3 text-sm" aria-label="Materials and care" id="part-care">
      {hasMaterials && (
        <>
          <PartHeading title="Materials" note={materialSource} />
          <Materials fibres={item.comp} />
        </>
      )}
      <PartHeading title="Care" note={isSameSource ? '' : careSource} />
      <CareSteps item={item} />
      {item.origin && <p className="text-muted-foreground">Made in {item.origin}</p>}
      {children}
    </section>
  );
}
