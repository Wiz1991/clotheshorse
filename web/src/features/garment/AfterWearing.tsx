import { after } from '../../../../shared/logic.ts';
import type { After, Item } from '../../../../shared/types.ts';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { useApp } from '../../lib/store.tsx';

/** Where a piece can go when it comes off. */
export const AFTER_WEARING: [After, string][] = [
  ['laundry', 'Laundry'],
  ['worn', 'Worn'],
  ['wardrobe', 'Wardrobe'],
];

/** What happens when nobody chose anything for this piece. */
export const findUsualPlace = (item: Item) => after({ ...item, after: undefined });

export function AfterWearing({ item }: { item: Item }) {
  const { act } = useApp();
  const usual = findUsualPlace(item);
  const save = (place: After) =>
    act('PATCH', `/api/items/${item.id}`, { after: place === usual ? null : place }, 'Saved');
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
      <span>After wearing</span>
      <SegmentedControl
        label="After wearing"
        value={after(item)}
        onChange={save}
        options={AFTER_WEARING}
      />
    </div>
  );
}
