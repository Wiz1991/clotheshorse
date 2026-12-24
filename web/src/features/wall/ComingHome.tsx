import { clsx } from 'clsx';
import { after, OCC } from '../../../../shared/logic.ts';
import type { Outing } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { useSorting } from '../today/use-sorting.ts';
import { WallPanel } from './WallPanel.tsx';
import { GarmentTile, getTileSpan, WallTiles } from './WallTiles.tsx';
import { MUTED, SINGLE_BUTTON } from './wall-classes.ts';

interface ComingHomeProps {
  outing: Outing;
  isFit: boolean;
  close: () => void;
  onSaved: () => void;
}

/** Coming home: every piece is one target that changes between Keep and Laundry. Coats and shoes go back on the hanger. */
export function ComingHome({ outing, isFit, close, onSaved }: ComingHomeProps) {
  const { items, getDestination, choose, feeling, toggleFeeling, save, isBusy } = useSorting(
    outing,
    () => {
      close();
      onSaved();
    },
  );
  return (
    <WallPanel
      title={outing.end ? OCC[outing.occ].label : 'Back home'}
      tools={
        <SegmentedControl
          size="big"
          label="Weather"
          value={feeling}
          onChange={toggleFeeling}
          options={[
            ['cold', 'Too cold'],
            ['warm', 'Too warm'],
          ]}
        />
      }
      close={close}
    >
      <WallTiles isFit={isFit}>
        {items.map((item, index) => {
          const isWashed = getDestination(item) === 'basket';
          const isFixed = after(item) === 'wardrobe';
          return (
            <GarmentTile
              key={item.id}
              item={item}
              isFit={isFit}
              span={getTileSpan(items.length, index)}
              label={`${item.name}: laundry`}
              isPressed={isWashed}
              onTap={isFixed ? undefined : () => choose(item, isWashed ? 'worn' : 'basket')}
              footer={<Destination isWashed={isWashed} isFixed={isFixed} />}
            />
          );
        })}
      </WallTiles>
      <Button disabled={isBusy} className={`${SINGLE_BUTTON} shrink-0`} onClick={save}>
        <Icon name="ok" />
        Done
      </Button>
    </WallPanel>
  );
}

function chooseLook(isWashed: boolean, isFixed: boolean) {
  if (isWashed) {
    return 'bg-foreground text-background';
  }
  return isFixed ? MUTED : 'border';
}

/** Where a piece goes, drawn as a button inside its tile. */
const Destination = ({ isWashed, isFixed }: { isWashed: boolean; isFixed: boolean }) => (
  <span
    className={clsx(
      'mt-1.5 flex h-13 w-full shrink-0 items-center justify-center gap-2.5 rounded-md text-base font-medium sm:text-xl',
      chooseLook(isWashed, isFixed),
    )}
  >
    <Icon name={isWashed ? 'basket' : 'wardrobe'} size={22} />
    {isWashed ? 'Laundry' : 'Keep'}
  </span>
);
