import type { ReactNode } from 'react';
import { DAY, slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { StyleTabs } from '../../components/stage/StyleTabs.tsx';
import { showTab } from '../../components/stage/style-tabs.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { describeGarment } from '../../lib/garment.ts';
import { date, statusText, wornNote } from '../../lib/words.ts';
import type { Wall } from './use-wall.ts';
import { WallActions } from './WallActions.tsx';
import { CenteredMessage } from './WallPanel.tsx';
import { GarmentTile, type GarmentTileProps, getTileSpan, WallTiles } from './WallTiles.tsx';
import { SINGLE_BUTTON, SMALL_BUTTON } from './wall-classes.ts';

/** The normal screen: the clothes, the row of styles and the main buttons. */
export function OutfitView({ wall, isFit }: { wall: Wall; isFit: boolean }) {
  const { state, view, close } = wall;
  const { trip, tab, tabs, nowKey, outings } = view;
  return (
    <>
      <h1 className="sr-only">{trip ? trip.place : tab.label}</h1>
      <div className="flex min-h-0 flex-1 animate-fade flex-col">
        <Clothes wall={wall} isFit={isFit} />
      </div>
      {!trip && state.items.length > 0 && (
        <StyleTabs
          size="big"
          tabs={tabs}
          chosenKey={tab.key}
          currentKey={nowKey}
          onChoose={picked => {
            close();
            showTab(state, picked, outings.current);
          }}
        />
      )}
      <WallActions wall={wall} isFit={isFit} />
    </>
  );
}

function Clothes({ wall, isFit }: { wall: Wall; isFit: boolean }) {
  const { trip, items, mode } = wall.view;
  if (trip) {
    return (
      <CenteredMessage title={trip.place} drawing="suitcase">
        <p className="text-lg text-muted-foreground">Back {date(trip.from + trip.days * DAY)}</p>
      </CenteredMessage>
    );
  }
  if (!items.length) {
    return <NoClothes wall={wall} />;
  }
  const describeTile = mode === 'home' ? describeHomeTile : describeOutfitTile;
  return (
    <WallTiles isFit={isFit}>
      {items.map((item, index) => (
        <GarmentTile
          key={item.id}
          item={item}
          isFit={isFit}
          span={getTileSpan(items.length, index)}
          {...describeTile(wall, item)}
        />
      ))}
    </WallTiles>
  );
}

type TileContent = Pick<GarmentTileProps, 'isFaded' | 'note' | 'label' | 'onTap' | 'children'>;

/** A piece for at home, which goes to the laundry from here. */
function describeHomeTile(wall: Wall, item: Item): TileContent {
  const { state, view, setOpen, sendToLaundry } = wall;
  const isOff = view.isOffAtHome(item);
  return {
    isFaded: isOff,
    note: isOff ? describeGarment(item, state) : wornNote(item, state),
    label: `Change ${item.name}`,
    onTap: () => setOpen({ kind: 'home-piece', item }),
    children: !isOff && !view.outings.current && (
      <Button
        variant="outline"
        className={`${SINGLE_BUTTON} mt-2.5 w-full shrink-0`}
        aria-label={`${item.name}: laundry`}
        onClick={() => sendToLaundry(item)}
      >
        <Icon name="basket" />
        Laundry
      </Button>
    ),
  };
}

/** A piece of the outfit that is worn or suggested. */
function describeOutfitTile(wall: Wall, item: Item): TileContent {
  const { state, view, suggestion, setOpen } = wall;
  const isWearing = view.mode === 'wearing';
  const isNotReady = suggestion.needs.includes(item);
  const label = `Change ${item.name}`;
  // taken off while out: it is somewhere else now, so there is nothing to change
  if (isWearing && view.outings.current!.did[item.id]) {
    return { isFaded: true, note: describeGarment(item, state), label };
  }
  return {
    isFaded: !isWearing && isNotReady,
    note: isNotReady ? statusText(item, state.settings) : wornNote(item, state),
    label,
    onTap: () => setOpen({ kind: 'swap', slot: slot(item) }),
  };
}

const LinkButton = ({ href, children }: { href: string; children: ReactNode }) => (
  <Button asChild variant="outline" className={SMALL_BUTTON}>
    <a href={href}>{children}</a>
  </Button>
);

/** Why there is nothing to show. A tablet has no other pages to link to. */
function NoClothes({ wall }: { wall: Wall }) {
  const { state, view, isTablet, setOpen } = wall;
  if (!state.items.length) {
    return (
      <CenteredMessage title="No clothes yet" drawing="empty">
        {!isTablet && (
          <LinkButton href="#add">
            <Icon name="plus" />
            Add clothes
          </LinkButton>
        )}
      </CenteredMessage>
    );
  }
  if (view.mode === 'home') {
    return (
      <CenteredMessage title="What do you wear at home?" drawing="hangers">
        <Button className={SMALL_BUTTON} onClick={() => setOpen({ kind: 'home' })}>
          <Icon name="wardrobe" />
          Choose
        </Button>
      </CenteredMessage>
    );
  }
  if (!view.obstacle) {
    return null;
  }
  const { title, drawing, link } = view.obstacle;
  return (
    <CenteredMessage title={title} drawing={drawing}>
      {link && !isTablet && <LinkButton href={link[0]}>{link[1]}</LinkButton>}
    </CenteredMessage>
  );
}
