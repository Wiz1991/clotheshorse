import { dryWhen, forYou, outfitName, pieces, styling } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { AddTile, OutfitGrid, OutfitTile } from '../../components/stage/OutfitTiles.tsx';
import { StageMessage } from '../../components/stage/StageMessage.tsx';
import { StyleTabs } from '../../components/stage/StyleTabs.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Reveal } from '../../components/ui/Reveal.tsx';
import { describeGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { statusText, wornNote } from '../../lib/words.ts';
import { explainNothing } from './nothing-to-wear.ts';
import { type Suggestion } from './suggestion.ts';
import type { Today, View } from './use-today.ts';

/** Why there is no outfit, and the way to where that can be changed. */
function NothingToWear({ suggestion }: { suggestion: Suggestion }) {
  const { s: state } = useApp();
  const { title, drawing, toWash, link } = explainNothing(state, suggestion, at =>
    dryWhen(at, state.now),
  );
  if (toWash?.length) {
    return (
      <StageMessage text={title} drawing={drawing}>
        <Button asChild size="sm">
          <a href="#laundry">
            <Icon name="basket" />
            Laundry
          </a>
        </Button>
      </StageMessage>
    );
  }
  return (
    <StageMessage text={title} drawing={drawing}>
      {link && (
        <Button asChild variant="outline" size="sm">
          <a href={link[0]}>{link[1]}</a>
        </Button>
      )}
    </StageMessage>
  );
}

type ClothesProps = { today: Today };

/** The row of styles, and below it the clothes that belong to the one that is picked. */
export function TodayClothes({ today }: ClothesProps) {
  const { list, selected, current, select } = today.tabs;
  const Clothes = CLOTHES[today.view];
  return (
    <section aria-label="What to wear" className="min-w-0">
      <StyleTabs tabs={list} chosenKey={selected} currentKey={current} onChoose={select} />
      {/* the clothes of the other style fade away over the new ones */}
      <Reveal className="mt-3 lg:mt-4">
        <div key={selected}>
          <Clothes today={today} />
        </div>
      </Reveal>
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
          <OutfitTile
            key={item.id}
            item={item}
            count={today.worn.length}
            index={index}
            isFaded={isDealtWith}
            note={isDealtWith ? describeGarment(item, state) : wornNote(item, state)}
            isOpen={today.isChanging(item)}
            onOpen={isDealtWith ? undefined : () => today.openSwap(item)}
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
      <StageMessage text="What do you wear at home?" drawing="hangers">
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
        <OutfitTile
          key={item.id}
          item={item}
          count={items.length}
          index={index}
          isFaded={isOff(item)}
          note={isOff(item) ? describeGarment(item, state) : wornNote(item, state)}
          isOpen={today.isChanging(item)}
          onOpen={() => today.openHomePiece(item)}
        />
      ))}
      <AddTile onOpen={() => today.openHomePiece()} />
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
          <OutfitTile
            key={item.id}
            item={item}
            count={items.length}
            index={index}
            isFaded={needs.includes(item)}
            note={needs.includes(item) ? statusText(item, state.settings) : wornNote(item, state)}
            isOpen={today.isChanging(item)}
            onOpen={() => today.openSwap(item)}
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
