// #wardrobe-wanted. Things that are not owned yet: does this one from a shop fit and go with the rest, prices being watched, and what is to be replaced.

import { useMemo, useState } from 'react';
import { slot } from '../../../../shared/logic.ts';
import { type Deal, type Item, type State, type Watch } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { PickGarmentSheet } from '../../components/PickGarmentSheet.tsx';
import { ShopPicture } from '../../components/RemotePicture.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { SIDE_COLUMN } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { DropdownMenu, DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { linkToGarment } from '../../lib/garment.ts';
import { MovingList } from '../../lib/motion/moving.tsx';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { able } from '../../lib/words.ts';
import { FindsSection } from './FindsSection.tsx';
import { isBroken, PriceAlertSheet, WatchCard } from './PriceAlerts.tsx';
import { ShopCheck } from './ShopCheck.tsx';
import { getFoundAt } from './sort-deals.ts';
import { PRODUCT_GRID, ShopPrice, WantedCard } from './WantedCard.tsx';

/** Tags that say a piece should be bought again. */
const REPLACE_TAG = /^(replace|replace soon|buy again|buy another|wanted|look for)$/i;
const findReplaceTag = (item: Item) => item.tags.find(tag => REPLACE_TAG.test(tag));
const listOtherTags = (item: Item) => item.tags.filter(tag => !REPLACE_TAG.test(tag));

/** Something owned that is worn out, or so good that it should be bought again. Marked here or on its page. */
function ReplacementCard({ item }: { item: Item }) {
  const { act } = useApp();
  const reason = /^replace/i.test(findReplaceTag(item) ?? '') ? 'Replace' : 'Buy again';
  const remove = () =>
    act('PATCH', `/api/items/${item.id}`, { tags: listOtherTags(item) }, 'Removed');
  return (
    <WantedCard
      title={item.name}
      url={linkToGarment(item)}
      isOwn
      picture={<GarmentPicture item={item} alt="" isTile />}
      menu={<DropdownMenuItem onClick={remove}>Remove</DropdownMenuItem>}
    >
      {[reason, item.size].filter(Boolean).join(', ')}
    </WantedCard>
  );
}

function AddReplacementSheet({ close }: { close: () => void }) {
  const { s: state, act } = useApp();
  const [tag, setTag] = useState<'replace' | 'buy again'>('replace');
  const mostWorn = useMemo(
    () =>
      state.items
        .filter(item => !findReplaceTag(item) && slot(item) !== 'base')
        .sort((a, b) => b.total - a.total),
    [state.items],
  );
  const mark = async (item: Item) => {
    if (await act('PATCH', `/api/items/${item.id}`, { tags: [...item.tags, tag] }, 'Added')) {
      close();
    }
  };
  return (
    <PickGarmentSheet title="Add replacement" items={mostWorn} close={close} onPick={mark}>
      <div>
        <SegmentedControl
          label="Reason"
          value={tag}
          onChange={setTag}
          options={[
            ['replace', 'Replace'],
            ['buy again', 'Buy again'],
          ]}
        />
      </div>
    </PickGarmentSheet>
  );
}

/** A find that was kept. */
function SavedFind({ deal }: { deal: Deal }) {
  const { s: state } = useApp();
  const triedOn = state.tryons.find(tryon => tryon.id === deal.tryon && tryon.state === 'ready');
  return (
    <WantedCard
      title={deal.title}
      url={deal.url}
      picture={
        triedOn?.media ? (
          <ShopPicture id={triedOn.media} alt="On you, made by AI" />
        ) : (
          <ShopPicture id={deal.image} isTile />
        )
      }
      price={
        deal.verified && <ShopPrice price={deal.price} before={deal.was} currency={deal.currency} />
      }
      menu={<FindMenu deal={deal} />}
    >
      <p>{deal.shop}</p>
      {!deal.verified && <p>Price in shop</p>}
      {deal.inStock === false && (
        <p className="text-destructive">{deal.size ? `Size ${deal.size} sold out` : 'Sold out'}</p>
      )}
    </WantedCard>
  );
}

function FindMenu({ deal }: { deal: Deal }) {
  const { s: state, act } = useApp();
  const address = `/api/deals/${deal.id}`;
  const canTryOn = able(state, 'tryon') && deal.image && state.bodyPhotos.length > 0;
  const setState = (next: Deal['state'], said: string) =>
    act('PATCH', address, { state: next }, said);
  const addBought = async () => {
    if (await act('POST', '/api/lookup', { text: deal.url })) {
      await setState('bought', 'Bought');
      go('add');
    }
  };
  const watchPrice = () =>
    act('POST', '/api/watches', { url: deal.url, ...(deal.size && { size: deal.size }) }, 'Added');
  return (
    <>
      <DropdownMenuItem onClick={addBought}>Bought it</DropdownMenuItem>
      {canTryOn && (
        <DropdownMenuItem
          onClick={() => act('POST', `${address}/tryon`, undefined, 'Making picture')}
        >
          Try on
        </DropdownMenuItem>
      )}
      <DropdownMenuItem onClick={watchPrice}>Price alert</DropdownMenuItem>
      <DropdownMenuItem isDestructive onClick={() => setState('hidden', 'Discarded')}>
        Discard
      </DropdownMenuItem>
    </>
  );
}

/** Everything that is wanted in one list: what needs a look first, then the newest, then what is to be replaced. */
function listWanted(state: State) {
  const isWatched = (deal: Deal) => state.watches.some(watch => watch.id === deal.watchId);
  const fromShops = [
    ...state.watches.map(watch => ({ watch, at: watch.created ?? 0, isFirst: isBroken(watch) })),
    // one with a price alert stands here as that, not a second time
    ...state.deals
      .filter(deal => deal.state === 'saved' && !isWatched(deal))
      .map(deal => ({ deal, at: getFoundAt(deal), isFirst: false })),
  ].sort((a, b) => Number(b.isFirst) - Number(a.isFirst) || b.at - a.at);
  return { fromShops, toReplace: state.items.filter(findReplaceTag) };
}

export function countWanted(state: State) {
  const { fromShops, toReplace } = listWanted(state);
  return fromShops.length + toReplace.length;
}

function WantedList() {
  const { s: state } = useApp();
  const [opened, setOpened] = useState<Watch | null>(null);
  const { fromShops, toReplace } = listWanted(state);
  const isEmpty = !fromShops.length && !toReplace.length;
  const close = () => setOpened(null);
  return (
    <section aria-label="List">
      {isEmpty ? (
        <EmptyState title="Nothing wanted yet" drawing="parcels">
          <AddToWanted isWide />
        </EmptyState>
      ) : (
        <>
          <SectionHeading title="List" note={countWanted(state)} />
          <MovingList className={PRODUCT_GRID}>
            {fromShops.map(thing =>
              'watch' in thing ? (
                <WatchCard
                  key={thing.watch.id}
                  watch={thing.watch}
                  onEdit={() => setOpened(thing.watch)}
                />
              ) : (
                <SavedFind key={thing.deal.id} deal={thing.deal} />
              ),
            )}
            {toReplace.map(item => (
              <ReplacementCard key={item.id} item={item} />
            ))}
          </MovingList>
        </>
      )}
      {opened && <PriceAlertSheet watch={opened} close={close} />}
    </section>
  );
}

/** Add on this tab: something from a shop, or something owned that should be bought again. Bought clothes go where Add always leads. */
export function AddToWanted({ isWide }: { isWide: boolean }) {
  const [adding, setAdding] = useState<'alert' | 'replacement' | null>(null);
  const close = () => setAdding(null);
  return (
    <>
      <DropdownMenu
        trigger={
          <Button
            variant={isWide ? 'outline' : 'ghost'}
            size={isWide ? 'default' : 'icon'}
            className="h-11!"
            aria-label="Add"
            title="Add"
          >
            <Icon name="plus" />
            {isWide && 'Add'}
          </Button>
        }
      >
        <DropdownMenuItem onClick={() => setAdding('alert')}>
          <Icon name="tag" />
          Price alert
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setAdding('replacement')}>
          <Icon name="refresh" />
          Replacement
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => go('add')}>
          <Icon name="wardrobe" />
          New clothes
        </DropdownMenuItem>
      </DropdownMenu>
      {adding === 'alert' && <PriceAlertSheet close={close} />}
      {adding === 'replacement' && <AddReplacementSheet close={close} />}
    </>
  );
}

/** On a laptop the list with the check beside it, elsewhere the check on top. */
export function WantedScreen() {
  const isWide = useWide();
  const lists = (
    <div className="grid gap-10">
      <FindsSection />
      <WantedList />
    </div>
  );
  if (!isWide) {
    return (
      <div className="grid gap-10">
        <ShopCheck />
        {lists}
      </div>
    );
  }
  return (
    <>
      <div className="mt-4">{lists}</div>
      <div className={SIDE_COLUMN}>
        <ShopCheck />
      </div>
    </>
  );
}
