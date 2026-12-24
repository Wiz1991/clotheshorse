import type { Item } from '../../../../shared/types.ts';
import { dryOf, settingText, washes } from '../../../../shared/washing.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';

/** How a single piece is washed on this machine, for its own page. */
export function GarmentWash({ item }: { item: Item }) {
  const { s: state } = useApp();
  if (!state.machine?.programmes.length) {
    return null;
  }
  const wash = washes([item], state.machine, state.settings)[0];
  if (!wash || (!wash.set && !wash.none)) {
    return null;
  }
  return (
    <p className="flex items-center gap-3 text-sm">
      <span className="grid w-7 place-items-center">
        <Icon name="washing" size={20} />
      </span>
      <span>
        {wash.none ? wash.none : settingText(wash)}
        {wash.set && wash.tumble.length > 0 && (
          <span className="block text-muted-foreground">{dryOf(wash).join(' · ')}</span>
        )}
      </span>
    </p>
  );
}
