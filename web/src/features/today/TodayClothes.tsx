import { forYou, outfitName, pieces, styling } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { OutfitGrid } from '../../components/stage/OutfitTiles.tsx';
import { StageMessage } from '../../components/stage/StageMessage.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { describeGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { statusText, wornNote } from '../../lib/words.ts';
import { More, StyleTabs, Tile } from '../../ui/Stage.tsx';
import { NothingToWear } from './NothingToWear.tsx';
import type { Today, View } from './use-today.ts';

type ClothesProps = { today: Today };

/** The row of styles, and below it the clothes that belong to the one that is picked. */
export function TodayClothes({ today }: ClothesProps) {
  const { list, selected, current, select } = today.tabs;
  const Clothes = CLOTHES[today.view];
  return (
    <section aria-label="What to wear" className="min-w-0">
      <StyleTabs l={list} at={selected} now={current} pick={select} />
      <div key={selected} className="mt-3 animate-in duration-200 fade-in lg:mt-4">
        <Clothes today={today} />
      </div>
    </section>
  );
}

function WornClothes({ today }: ClothesProps) {
  const { s: state } = useApp();
  const { did } = today.outside!;
  return (
    <OutfitGrid>
      {today.worn.map((item, index) => {
        const isDealtWith = !!did[item.id];
        return (
          <Tile
            key={item.id}
            i={item}
            n={today.worn.length}
            k={index}
            faded={isDealtWith}
            note={isDealtWith ? describeGarment(item, state) : wornNote(item, state)}
            on={today.isChanging(item)}
            open={isDealtWith ? undefined : () => today.openSwap(item)}
          />
        );
      })}
    </OutfitGrid>
  );
}

function HomeClothes({ today }: ClothesProps) {
  const { s: state } = useApp();
  const { items, on } = today.atHome;
  if (!items.length) {
    return (
      <StageMessage text="What do you wear at home?">
        <Button size="sm" onClick={today.openHomeClothes}>
          <Icon name="wardrobe" />
          Choose
        </Button>
      </StageMessage>
    );
  }
  const isOff = (item: Item) => !today.outside && (!on?.ids.includes(item.id) || !!on.did[item.id]);
  return (
    <OutfitGrid>
      {items.map((item, index) => (
        <Tile
          key={item.id}
          i={item}
          n={items.length}
          k={index}
          faded={isOff(item)}
          note={isOff(item) ? describeGarment(item, state) : wornNote(item, state)}
          on={today.isChanging(item)}
          open={() => today.openHomePiece(item)}
        />
      ))}
      <More open={() => today.openHomePiece()} />
    </OutfitGrid>
  );
}

function SuggestedClothes({ today }: ClothesProps) {
  const { s: state } = useApp();
  const { outfit, suggestion } = today;
  if (!outfit) {
    return <NothingToWear suggestion={suggestion} />;
  }
  const { needs, context } = suggestion;
  const items = pieces(outfit);
  const tips = [forYou(outfit, context), styling(outfit, context)[0]].filter(tip => !!tip);
  return (
    <div role="region" aria-label={outfitName(outfit)}>
      <OutfitGrid>
        {items.map((item, index) => (
          <Tile
            key={item.id}
            i={item}
            n={items.length}
            k={index}
            faded={needs.includes(item)}
            note={needs.includes(item) ? statusText(item, state.settings) : wornNote(item, state)}
            on={today.isChanging(item)}
            open={() => today.openSwap(item)}
          />
        ))}
      </OutfitGrid>
      {tips.length > 0 && (
        <div className="mt-3 grid gap-1 text-sm text-muted-foreground">
          {tips.map(tip => (
            <p key={tip}>{tip}</p>
          ))}
        </div>
      )}
    </div>
  );
}

const CLOTHES: Record<View, (props: ClothesProps) => React.ReactNode> = {
  worn: WornClothes,
  home: HomeClothes,
  suggestion: SuggestedClothes,
};
