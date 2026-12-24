import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { formatPaidPrice, formatPrice } from '../../lib/price.ts';
import { useApp } from '../../lib/store.tsx';
import { costPerWear, date } from '../../lib/words.ts';
import { GarmentSection } from './GarmentSection.tsx';

const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="flex min-h-9 items-center justify-between gap-4 py-1.5 text-sm">
    <dt className="text-muted-foreground">{name}</dt>
    <dd className="text-right [overflow-wrap:anywhere]">{children}</dd>
  </div>
);

/** In the currency of the person, with what was paid under it when that was another one. */
function Price({ price, currency }: { price: number; currency: string }) {
  const { s: state } = useApp();
  const paid = formatPaidPrice(state, price, currency);
  return (
    <>
      {formatPrice(state, price, currency)}
      {paid && <span className="block text-[13px] text-muted-foreground">{paid} paid</span>}
    </>
  );
}

const formatBuyingDate = (time: number) =>
  new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function getShopName(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'Shop';
  }
}

function Shop({ item }: { item: Item }) {
  if (!item.url || !/^https:\/\//i.test(item.url)) {
    return item.store;
  }
  return (
    <a
      className="hit-x underline underline-offset-4"
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {item.store || getShopName(item.url)}
    </a>
  );
}

export function PurchaseSection({ item }: { item: Item }) {
  const { s: state } = useApp();
  const currency = item.currency ?? state.settings.currency;
  const perWear = costPerWear(item);
  return (
    <GarmentSection id="part-details" title="Bought">
      <dl className="divide-y border-t">
        {item.price !== undefined && (
          <Fact name="Price">
            <Price price={item.price} currency={currency} />
          </Fact>
        )}
        {!!item.total && perWear !== undefined && (
          <Fact name="Per wear">
            {formatPrice(state, Math.round(perWear * 100) / 100, currency)}
          </Fact>
        )}
        <Fact name="Last worn">{item.last ? date(item.last) : 'Never'}</Fact>
        {!!item.bought && <Fact name="Bought">{formatBuyingDate(item.bought)}</Fact>}
        {(item.store || item.url) && (
          <Fact name="Shop">
            <Shop item={item} />
          </Fact>
        )}
        {item.code && <Fact name="Code">{item.code}</Fact>}
      </dl>
    </GarmentSection>
  );
}
