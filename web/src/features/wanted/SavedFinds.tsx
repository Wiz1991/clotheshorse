import type { Deal } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { ShopRowMenu, ShopRowPicture, ShopRowPrice, ShopRowTitle } from './ShopRow.tsx';
import { sortNewestFirst } from './sort-deals.ts';

/** Finds that were kept. One with a price alert stands there, not here a second time. */
export function SavedFinds() {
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
