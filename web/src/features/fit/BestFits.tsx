import { useState } from 'react';
import { SLOT_NAMES, slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { PickGarmentSheet } from '../../components/PickGarmentSheet.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { FIT_SLOTS, type RefSlot } from '../../lib/fitcheck/index.ts';
import { useApp } from '../../lib/store.tsx';
import { useSaveBestFit } from './use-save-best-fit.ts';

/** The measured ones first, then what is worn most. */
const listCandidates = (items: Item[], kind: RefSlot) =>
  items
    .filter(item => slot(item) === kind)
    .sort((one, other) => +!!other.fit - +!!one.fit || (other.total || 0) - (one.total || 0));

/** The piece that fits best for each part of the body. Without measurements everything else is compared with it. */
export function BestFits() {
  const { s: state, byId } = useApp();
  const [picking, setPicking] = useState<RefSlot | null>(null);
  const refs = state.settings.body.refs ?? {};
  const kinds = FIT_SLOTS.filter(kind => state.items.some(item => slot(item) === kind));
  if (!kinds.length) {
    return null;
  }
  const findBest = (kind: RefSlot) => {
    const id = refs[kind];
    return id ? byId(id) : undefined;
  };
  return (
    <section aria-label="Fits you best">
      <SectionHeading title="Fits you best" />
      <ul className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-4">
        {kinds.map(kind => (
          <li key={kind} className="min-w-0">
            <BestFitButton
              item={findBest(kind)}
              kindName={SLOT_NAMES[kind]}
              onOpen={() => setPicking(kind)}
            />
          </li>
        ))}
      </ul>
      {picking && (
        <BestFitPicker kind={picking} chosenId={refs[picking]} close={() => setPicking(null)} />
      )}
    </section>
  );
}

interface BestFitButtonProps {
  item?: Item;
  kindName: string;
  onOpen: () => void;
}

const BestFitButton = ({ item, kindName, onOpen }: BestFitButtonProps) => (
  <button
    type="button"
    aria-label={`${item ? 'Change' : 'Choose'} ${kindName.toLowerCase()}`}
    className="block w-full text-left"
    onClick={onOpen}
  >
    <span
      className={cn(
        'relative mb-2 grid aspect-[8/5] place-items-center',
        item ? 'bg-tile' : 'border border-dashed text-muted-foreground',
      )}
    >
      {item ? (
        <GarmentPicture
          item={item}
          width={480}
          alt=""
          isWhole
          className="absolute inset-0 size-full object-contain p-2"
        />
      ) : (
        <Icon name="plus" />
      )}
    </span>
    <span className="block truncate text-sm">{item?.name ?? 'Choose'}</span>
    <span className="block text-[13px] text-muted-foreground">{kindName}</span>
  </button>
);

interface BestFitPickerProps {
  kind: RefSlot;
  chosenId?: string;
  close: () => void;
}

function BestFitPicker({ kind, chosenId, close }: BestFitPickerProps) {
  const { s: state } = useApp();
  const saveBestFit = useSaveBestFit();
  const save = async (id?: string) => {
    await saveBestFit(kind, id);
    close();
  };
  return (
    <PickGarmentSheet
      title={SLOT_NAMES[kind]}
      items={listCandidates(state.items, kind)}
      describe={item => (item.fit ? item.size : 'Not measured')}
      selectedId={chosenId ?? ''}
      close={close}
      onPick={item => save(item.id)}
    >
      {chosenId && (
        <Button variant="outline" className="justify-self-start" onClick={() => save()}>
          Remove
        </Button>
      )}
    </PickGarmentSheet>
  );
}
