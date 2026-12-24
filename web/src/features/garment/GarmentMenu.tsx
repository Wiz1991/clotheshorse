import type { ComponentProps } from 'react';
import { after, where } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { canMeasure, listMeasurements } from './measurements.ts';
import { REPLACE_TAG } from './replace-tag.ts';

const MenuRow = (props: ComponentProps<typeof DropdownMenuItem>) => (
  <DropdownMenuItem className="min-h-11 pointer-fine:min-h-9" {...props} />
);

function useGarmentActions(item: Item) {
  const { act } = useApp();
  const address = `/api/items/${item.id}`;
  const isToReplace = item.tags.includes(REPLACE_TAG);
  return {
    isToReplace,
    duplicate: async () => {
      const copy = await act<Item>('POST', `${address}/copy`, {}, 'Duplicated');
      if (copy?.data) {
        location.hash = `item-${encodeURIComponent(copy.data.id)}`;
      }
    },
    toggleReplace: () => {
      const tags = isToReplace
        ? item.tags.filter(tag => tag !== REPLACE_TAG)
        : [...item.tags, REPLACE_TAG];
      act('PATCH', address, { tags }, isToReplace ? 'Removed' : 'In Wanted');
    },
    sendToLaundry: () => act('POST', '/api/piece', { id: item.id, to: 'basket' }, 'In laundry'),
    putAway: () => act('PATCH', address, { status: 'away' }, 'Away'),
    sendToRepair: () => act('PATCH', address, { status: 'repair' }, 'Repair'),
    remove: () => {
      location.replace('#wardrobe');
      act('DELETE', address, undefined, 'Deleted');
    },
  };
}

export function GarmentMenu({ item, onMeasure }: { item: Item; onMeasure: () => void }) {
  const { s: state } = useApp();
  const actions = useGarmentActions(item);
  const place = where(item, state.now, state.settings).k;
  const isMeasured = listMeasurements(item).length > 0;
  // what goes back in the wardrobe after wearing has no other way to the laundry
  const canGoToLaundry = place === 'ready' && after(item) === 'wardrobe';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="More" title="More">
          <Icon name="more" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canMeasure(item) && (
          <MenuRow onSelect={onMeasure}>
            {isMeasured ? 'Edit measurements' : 'Add measurements'}
          </MenuRow>
        )}
        <MenuRow onSelect={actions.duplicate}>Duplicate</MenuRow>
        <MenuRow onSelect={actions.toggleReplace}>
          {actions.isToReplace ? 'Do not replace' : 'Replace'}
        </MenuRow>
        {canGoToLaundry && <MenuRow onSelect={actions.sendToLaundry}>Needs cleaning</MenuRow>}
        {place !== 'away' && (
          <>
            <MenuRow onSelect={actions.putAway}>Lent or stored</MenuRow>
            <MenuRow onSelect={actions.sendToRepair}>In repair</MenuRow>
          </>
        )}
        <DropdownMenuSeparator />
        <MenuRow variant="destructive" onSelect={actions.remove}>
          Delete
        </MenuRow>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
