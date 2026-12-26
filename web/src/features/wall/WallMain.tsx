import { clsx } from 'clsx';
import { useMemo } from 'react';
import { after, OCC, SLOT_NAMES, slot } from '../../../../shared/logic.ts';
import type { Item, Outing } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { useApp } from '../../lib/store.tsx';
import { date, wornNote } from '../../lib/words.ts';
import { showWhatIsOn } from '../today/suggestion-session.ts';
import { useSorting } from '../today/use-sorting.ts';
import { useHomeChoices } from '../wardrobe/use-home-choices.ts';
import { OPTIONAL_SLOTS, useSlotChoices } from '../wardrobe/use-slot-choices.ts';
import { LaundryList } from './LaundryList.tsx';
import { OutfitView } from './OutfitView.tsx';
import { ThisTablet } from './ThisTablet.tsx';
import type { Wall } from './use-wall.ts';
import { CenteredMessage, WallPanel } from './WallPanel.tsx';
import { GarmentChoices, GarmentTile, getTileSpan, WallTiles } from './WallTiles.tsx';
import { MUTED, SINGLE_BUTTON, SMALL_BUTTON } from './wall-classes.ts';

interface ComingHomeProps {
  outing: Outing;
  isFit: boolean;
  close: () => void;
  onSaved: () => void;
}

/** Coming home: every piece is one target that changes between Keep and Laundry. Coats and shoes go back on the hanger. */
function ComingHome({ outing, isFit, close, onSaved }: ComingHomeProps) {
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
          isBig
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

interface PiecePanelProps {
  title: string;
  /** The one to replace is left out. */
  current?: Item;
  ready: Item[];
  isFit: boolean;
  describe: (item: Item) => string;
  onPick: (item: Item) => void;
  onTakeOff?: () => void;
  close: () => void;
}

function PiecePanel({ title, current, ready, onTakeOff, close, ...choice }: PiecePanelProps) {
  const choices = ready.filter(item => item.id !== current?.id);
  return (
    <WallPanel
      title={title}
      tools={
        onTakeOff && (
          <Button variant="outline" className={SMALL_BUTTON} onClick={onTakeOff}>
            Take off
          </Button>
        )
      }
      close={close}
    >
      {choices.length ? (
        <GarmentChoices items={choices} {...choice} />
      ) : (
        <CenteredMessage title="Nothing here" drawing="empty" />
      )}
    </WallPanel>
  );
}

/** Another piece for one part of the outfit. */
function SwapPanel({ wall, tapped, isFit }: { wall: Wall; tapped: Item; isFit: boolean }) {
  const place = slot(tapped);
  const { s: state } = useApp();
  const { suggestion, view, close, pickPiece } = wall;
  // two accessories share a place: the one that was tapped is the one to change
  const worn = view.items.find(item => item.id === tapped.id);
  const outfit = view.suggested ?? (worn ? { ...view.outfit, [place]: worn } : view.outfit);
  const wornFor = view.mode === 'wearing' ? view.outings.current!.occ : undefined;
  const context = useMemo(
    () => (wornFor ? { ...suggestion.context, occ: wornFor, at: undefined } : suggestion.context),
    [suggestion.context, wornFor],
  );
  const { ready } = useSlotChoices(place, outfit, context, suggestion.items);
  const current = outfit[place];
  const describe = (item: Item) => {
    const plan = wornFor ? undefined : suggestion.kept.get(item.id);
    return plan ? `Planned ${date(plan.at)}` : wornNote(item, state);
  };
  const canTakeOff = !!current && OPTIONAL_SLOTS.includes(place);
  return (
    <PiecePanel
      title={SLOT_NAMES[place]}
      current={current}
      ready={ready}
      isFit={isFit}
      describe={describe}
      onPick={item => pickPiece(place, current, item.id)}
      onTakeOff={canTakeOff ? () => pickPiece(place, current, null) : undefined}
      close={close}
    />
  );
}

interface HomePiecePanelProps {
  /** The one to replace. Without it one more is put on. */
  current?: Item;
  isFit: boolean;
  close: () => void;
}

/** Another piece for at home, or one more. */
function HomePiecePanel({ current, isFit, close }: HomePiecePanelProps) {
  const { s: state } = useApp();
  const { ready, pick, takeOff } = useHomeChoices(current, close);
  return (
    <PiecePanel
      title={current ? SLOT_NAMES[slot(current)] : 'Add'}
      current={current}
      ready={ready}
      isFit={isFit}
      describe={item => wornNote(item, state)}
      onPick={pick}
      onTakeOff={takeOff}
      close={close}
    />
  );
}

interface WallMainProps {
  wall: Wall;
  isFit: boolean;
  onDarken: () => void;
}

/** The outfit, or what was opened in its place. */
export function WallMain({ wall, isFit, onDarken }: WallMainProps) {
  const { view, open, suggestion, close } = wall;
  if (open?.kind === 'coming-home') {
    const outing = view.outings.today.find(({ id }) => id === open.outingId);
    if (outing) {
      return (
        <ComingHome
          key={outing.id}
          outing={outing}
          isFit={isFit}
          close={close}
          onSaved={() => showWhatIsOn(suggestion.session)}
        />
      );
    }
  }
  if (open?.kind === 'laundry') {
    return (
      <WallPanel title="Laundry" close={close}>
        <LaundryList wall={wall} />
      </WallPanel>
    );
  }
  if (open?.kind === 'tablet') {
    const darken = () => {
      close();
      onDarken();
    };
    return <ThisTablet close={close} onDarken={darken} />;
  }
  if (open?.kind === 'swap' && view.items.length > 0 && view.mode !== 'home') {
    return <SwapPanel key={open.item.id} wall={wall} tapped={open.item} isFit={isFit} />;
  }
  if (open?.kind === 'home-piece' && view.mode === 'home') {
    return <HomePiecePanel key={open.item?.id} current={open.item} isFit={isFit} close={close} />;
  }
  return <OutfitView wall={wall} isFit={isFit} />;
}
