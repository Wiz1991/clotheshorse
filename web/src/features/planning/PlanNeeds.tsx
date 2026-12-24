import type { ReactNode } from 'react';
import type { Slot } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { useApp } from '../../lib/store.tsx';
import { soon } from '../../lib/words.ts';
import type { PlanState } from './plan-state.ts';
import { describeWashBy, isDueSoon } from './plan-words.ts';

const NO_PIECE: Partial<Record<Slot, string>> = {
  top: 'No tops',
  bottom: 'No trousers',
  shoes: 'No shoes',
};

export const UrgentText = ({ children }: { children: ReactNode }) => (
  <span className="text-destructive">{children}</span>
);
const Need = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-11 items-center justify-between gap-3 text-sm">{children}</div>
);
const SecondLine = ({ children }: { children: ReactNode }) => (
  <span className="block text-[13px] text-muted-foreground">{children}</span>
);
const NeedLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Button asChild variant="outline" size="sm">
    <a href={href}>{children}</a>
  </Button>
);

export interface PlanNeedsProps {
  planState: PlanState;
  /** Wears these pieces instead. */
  onChange: (ids: string[]) => void;
}

/** What a plan still needs, in a line with one button. Nothing when all is well. */
export function PlanNeeds({ planState, onChange }: PlanNeedsProps) {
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
