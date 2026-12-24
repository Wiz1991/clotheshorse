import { compare, fit } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { refOf } from '../../lib/fitcheck.ts';
import { useApp } from '../../lib/store.tsx';
import { OwnFit } from '../../ui/FitCheck.tsx';
import { GarmentSection } from './GarmentSection.tsx';
import { listMeasurements } from './measurements.ts';

/** How it fits. The bare measurements show only while nothing can be said about them. */
export function FitSection({ item, onMeasure }: { item: Item; onMeasure: () => void }) {
  const { s: state } = useApp();
  const measurements = listMeasurements(item);
  const verdict = fit(item, state.settings.body) ?? compare(item, refOf(state, item));
  return (
    <GarmentSection id="part-fit" title="Fit">
      {!verdict && measurements.length > 0 && (
        <ul className="grid gap-1.5 text-sm">
          {measurements.map(({ name, size }) => (
            <li key={name} className="grid grid-cols-[96px_minmax(0,1fr)]">
              <span className="text-muted-foreground">{name}</span>
              <span className="tabular-nums">{size} cm</span>
            </li>
          ))}
        </ul>
      )}
      <OwnFit i={item}>
        <Button variant="outline" size="sm" onClick={onMeasure}>
          {measurements.length ? 'Edit measurements' : 'Add measurements'}
        </Button>
      </OwnFit>
    </GarmentSection>
  );
}
