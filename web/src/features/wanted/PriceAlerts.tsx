import { useState } from 'react';
import type { Watch } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { usePrice } from '../../lib/price.ts';
import { useApp } from '../../lib/store.tsx';
import { cap } from '../../lib/words.ts';
import { PriceAlertSheet } from './PriceAlertSheet.tsx';
import { ShopRowMenu, ShopRowPicture, ShopRowPrice, ShopRowTitle } from './ShopRow.tsx';

const isBroken = (watch: Watch) => watch.state === 'broken';

/** The ones that need help first, then the newest. */
const sortWatches = (watches: Watch[]) =>
  [...watches].sort(
    (a, b) => Number(isBroken(b)) - Number(isBroken(a)) || (b.created ?? 0) - (a.created ?? 0),
  );

export function PriceAlerts() {
  const { s: state } = useApp();
  const [opened, setOpened] = useState<Watch | 'new' | null>(null);
  const watches = sortWatches(state.watches);
  return (
    <section aria-label="Price alerts">
      <SectionHeading title="Price alerts">
        <Button
          variant="outline"
          size="sm"
          aria-label="Add price alert"
          onClick={() => setOpened('new')}
        >
          <Icon name="plus" size={16} />
          Add
        </Button>
      </SectionHeading>
      {watches.length > 0 && (
        <MovingList className="divide-y border-y">
          {watches.map(watch => (
            <WatchRow key={watch.id} watch={watch} onEdit={() => setOpened(watch)} />
          ))}
        </MovingList>
      )}
      {opened && (
        <PriceAlertSheet
          watch={opened === 'new' ? undefined : opened}
          close={() => setOpened(null)}
        />
      )}
    </section>
  );
}

function WatchRow({ watch, onEdit }: { watch: Watch; onEdit: () => void }) {
  const { act } = useApp();
  const address = `/api/watches/${watch.id}`;
  return (
    <li className="flex items-center gap-3 py-3">
      <ShopRowPicture id={watch.image} />
      <div className="flex-1 text-sm">
        <ShopRowTitle title={watch.title} url={watch.url} />
        <WatchFacts watch={watch} />
        <WatchStatus watch={watch} />
      </div>
      <div className="text-right text-sm">
        <WatchPrice watch={watch} />
      </div>
      <ShopRowMenu title={watch.title}>
        {isBroken(watch) && (
          <DropdownMenuItem onSelect={() => act('PATCH', address, { state: 'on' }, 'Reading')}>
            Try again
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={onEdit}>Edit</DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => act('DELETE', address, undefined, 'Deleted')}
        >
          Delete
        </DropdownMenuItem>
      </ShopRowMenu>
    </li>
  );
}

function describeSize({ size, inStock }: Watch) {
  if (!size || inStock === undefined) {
    return size;
  }
  return `${size} ${inStock ? 'in stock' : 'sold out'}`;
}

/** The size, and the price it is waiting for. */
function WatchFacts({ watch }: { watch: Watch }) {
  const formatPrice = usePrice();
  const target = watch.target !== undefined && `below ${formatPrice(watch.target, watch.currency)}`;
  const line = [describeSize(watch), target].filter(Boolean).join(', ');
  return line && <span className="block text-[13px] text-muted-foreground">{cap(line)}</span>;
}

function WatchStatus({ watch }: { watch: Watch }) {
  if (isBroken(watch) || watch.error) {
    return (
      <span className="block text-[13px] text-destructive">
        {isBroken(watch) ? 'Price not readable' : 'Not read today'}
      </span>
    );
  }
  return (
    watch.state === 'off' && <span className="block text-[13px] text-muted-foreground">Paused</span>
  );
}

function WatchPrice({ watch }: { watch: Watch }) {
  if (watch.price !== undefined) {
    return (
      <ShopRowPrice
        price={watch.price}
        before={watch.prices?.[0]?.price}
        currency={watch.currency}
      />
    );
  }
  return !watch.error && watch.state === 'on' && <Spinner label="Reading" />;
}
