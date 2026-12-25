// #wardrobe-wanted. Things that are not owned yet: does this one from a shop fit and go with the rest, prices being watched, and what is to be replaced.

import { useMemo, useState } from 'react';
import { slot } from '../../../../shared/logic.ts';
import { type Deal, type Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { PickGarmentSheet } from '../../components/PickGarmentSheet.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { linkToGarment } from '../../lib/garment.ts';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { FindsSection } from './FindsSection.tsx';
import { PriceAlerts } from './PriceAlerts.tsx';
import { ShopCheck } from './ShopCheck.tsx';
import { ShopRowMenu, ShopRowPicture, ShopRowPrice, ShopRowTitle } from './ShopRow.tsx';
import { sortNewestFirst } from './sort-deals.ts';

/** Tags that say a piece should be bought again. */
const REPLACE_TAG = /^(replace|replace soon|buy again|buy another|wanted|look for)$/i;
const findReplaceTag = (item: Item) => item.tags.find(tag => REPLACE_TAG.test(tag));
const listOtherTags = (item: Item) => item.tags.filter(tag => !REPLACE_TAG.test(tag));

/** Pieces that are worn out, or so good that they should be bought again. Marked here or on the page of the piece. */
function Replacements() {
  const { s: state } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const marked = state.items.filter(findReplaceTag);
  return (
    <section aria-label="Replace">
      <SectionHeading title="Replace">
        <Button
          variant="outline"
          size="sm"
          aria-label="Add replacement"
          onClick={() => setIsAdding(true)}
        >
          <Icon name="plus" size={16} />
          Add
        </Button>
      </SectionHeading>
      {marked.length > 0 && (
        <MovingList className="divide-y border-y">
          {marked.map(item => (
            <ReplacementRow key={item.id} item={item} />
          ))}
        </MovingList>
      )}
      {isAdding && <AddReplacementSheet close={() => setIsAdding(false)} />}
    </section>
  );
}

function ReplacementRow({ item }: { item: Item }) {
  const { act } = useApp();
  const reason = /^replace/i.test(findReplaceTag(item) ?? '') ? 'Replace' : 'Buy again';
  const remove = () =>
    act('PATCH', `/api/items/${item.id}`, { tags: listOtherTags(item) }, 'Removed');
  return (
    <li className="flex min-h-20 items-center gap-3 py-3">
      <span className="block h-14 w-11 shrink-0 bg-tile">
        <GarmentPicture item={item} width={160} alt="" className="size-full object-contain p-0.5" />
      </span>
      <p className="flex-1 text-sm">
        <a href={linkToGarment(item)} className="-my-3 block py-3 no-underline hover:underline">
          {item.name}
        </a>
        <span className="block text-[13px] text-muted-foreground">
          {[reason, item.size].filter(Boolean).join(', ')}
        </span>
      </p>
      <IconButton
        icon="close"
        label={`Remove ${item.name}`}
        title="Remove"
        iconSize={18}
        className="-mr-2"
        onClick={remove}
      />
    </li>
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

/** Finds that were kept. One with a price alert stands there, not here a second time. */
function SavedFinds() {
  const { s: state } = useApp();
  const isWatched = (deal: Deal) => state.watches.some(watch => watch.id === deal.watchId);
  const saved = sortNewestFirst(
    state.deals.filter(deal => deal.state === 'saved' && !isWatched(deal)),
  );
  if (!saved.length) {
    return null;
  }
  return (
    <section aria-label="Saved">
      <SectionHeading title="Saved" />
      <MovingList className="divide-y border-y">
        {saved.map(deal => (
          <SavedFind key={deal.id} deal={deal} />
        ))}
      </MovingList>
    </section>
  );
}

function SavedFind({ deal }: { deal: Deal }) {
  const { s: state } = useApp();
  const triedOn = state.tryons.find(tryon => tryon.id === deal.tryon && tryon.state === 'ready');
  const pictureOnYou = triedOn?.media;
  return (
    <li className="flex items-center gap-3 py-3">
      <ShopRowPicture
        id={pictureOnYou ?? deal.image}
        alt={pictureOnYou ? 'On you, made by AI' : ''}
      />
      <div className="min-w-0 flex-1 text-sm">
        <ShopRowTitle title={deal.title} url={deal.url} />
        <span className="block text-[13px] text-muted-foreground">{deal.shop}</span>
        {deal.inStock === false && (
          <span className="block text-[13px] text-destructive">
            {deal.size ? `Size ${deal.size} sold out` : 'Sold out'}
          </span>
        )}
      </div>
      <div className="text-right text-sm">
        {deal.verified ? (
          <ShopRowPrice price={deal.price} before={deal.was} currency={deal.currency} />
        ) : (
          <span className="text-muted-foreground">Price in shop</span>
        )}
      </div>
      <FindMenu deal={deal} />
    </li>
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
    <ShopRowMenu title={deal.title}>
      <DropdownMenuItem onSelect={addBought}>Bought it</DropdownMenuItem>
      {canTryOn && (
        <DropdownMenuItem
          onSelect={() => act('POST', `${address}/tryon`, undefined, 'Making picture')}
        >
          Try on
        </DropdownMenuItem>
      )}
      <DropdownMenuItem onSelect={watchPrice}>Price alert</DropdownMenuItem>
      <DropdownMenuItem variant="destructive" onSelect={() => setState('hidden', 'Discarded')}>
        Discard
      </DropdownMenuItem>
    </ShopRowMenu>
  );
}

export function WantedScreen() {
  return (
    <div className="grid gap-12">
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        <ShopCheck />
        <div className="grid gap-10">
          <PriceAlerts />
          <Replacements />
        </div>
      </div>
      <FindsSection />
      <SavedFinds />
    </div>
  );
}
