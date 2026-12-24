import { type ReactNode, useMemo } from 'react';
import { slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { canCheckFit, findReference, judgeFit, type RefSlot } from '../../lib/fitcheck/index.ts';
import { useApp } from '../../lib/store.tsx';
import { FitDetails } from './FitDetails.tsx';
import { useSaveBestFit } from './use-save-best-fit.ts';
import { Verdict } from './Verdict.tsx';

/** The fit of an owned piece, on its page. The children are more buttons. */
export function OwnFit({ item, children }: { item: Item; children?: ReactNode }) {
  const { s: state } = useApp();
  const saveBestFit = useSaveBestFit();
  const { body } = state.settings;
  const kind = slot(item) as RefSlot;
  const isBestFit = body.refs?.[kind] === item.id;
  const judged = useMemo(
    () => judgeFit(item, body, findReference(state, item)),
    [item, body, state.items],
  );
  return (
    <>
      {judged.k !== 'unknown' && (
        <>
          <Verdict verdict={judged.k} text={judged.text} />
          <FitDetails item={item} judged={judged} />
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {children}
        {judged.why === 'body' && (
          <Button asChild variant="outline" size="sm">
            <a href="#you-size">Add my size</a>
          </Button>
        )}
        {item.fit && canCheckFit(item) && (
          <Button
            variant="outline"
            size="sm"
            aria-pressed={isBestFit}
            onClick={() => saveBestFit(kind, isBestFit ? undefined : item.id)}
          >
            {isBestFit && <Icon name="ok" size={16} />}
            Best fit
          </Button>
        )}
      </div>
    </>
  );
}
