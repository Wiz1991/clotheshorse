import { useState } from 'react';
import type { Watch } from '../../../../shared/types.ts';
import { ShopPicture } from '../../components/RemotePicture.tsx';
import { NumberInput } from '../../components/TextInput.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { Field } from '../../components/ui/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { usePrice } from '../../lib/price.ts';
import { completeLink, looksLikeLink } from '../../lib/shop-link.ts';
import { useApp } from '../../lib/store.tsx';
import { cap, date } from '../../lib/words.ts';
import { ShopPrice, WantedCard } from './WantedCard.tsx';

const MOST_PRICES = 5;

interface PriceAlertSheetProps {
  /** Without it, a new one is made. */
  watch?: Watch;
  close: () => void;
}

function usePriceAlertForm({ watch, close }: PriceAlertSheetProps) {
  const { act } = useApp();
  const [url, setUrl] = useState('');
  const [size, setSize] = useState(watch?.size ?? '');
  const [target, setTarget] = useState(watch?.target);

  const sendNew = () =>
    act(
      'POST',
      '/api/watches',
      {
        url: completeLink(url),
        ...(size.trim() && { size: size.trim() }),
        ...(target && { target }),
      },
      'Added',
    );
  const sendChange = (id: string) =>
    act(
      'PATCH',
      `/api/watches/${id}`,
      { size: size.trim() || null, target: target ?? null },
      'Saved',
    );
  const save = async () => {
    if (!watch && !looksLikeLink(url)) {
      throw new Error('Paste a product link');
    }
    return watch ? sendChange(watch.id) : sendNew();
  };
  return { url, setUrl, size, setSize, target, setTarget, save };
}

export function PriceAlertSheet({ watch, close }: PriceAlertSheetProps) {
  const { s: state } = useApp();
  const form = usePriceAlertForm({ watch, close });
  return (
    <Sheet title={watch ? 'Edit price alert' : 'Add price alert'} close={close} onDo={form.save}>
      {watch ? (
        <p className="text-sm">{watch.title}</p>
      ) : (
        <Field label="Product link">
          <Input
            inputMode="url"
            autoComplete="off"
            autoFocus
            placeholder="https://shop.com/product"
            maxLength={2000}
            value={form.url}
            onChange={event => form.setUrl(event.target.value)}
          />
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Size">
          <Input
            value={form.size}
            maxLength={40}
            autoComplete="off"
            placeholder="Any"
            onChange={event => form.setSize(event.target.value)}
          />
        </Field>
        <Field label={`Below, ${watch?.currency ?? state.settings.currency}`}>
          <NumberInput
            isPrice
            value={form.target}
            onChange={form.setTarget}
            placeholder="Any drop"
          />
        </Field>
      </div>
      {watch && <PastPrices watch={watch} />}
    </Sheet>
  );
}

/** The last prices, the newest first. One alone says nothing. */
function PastPrices({ watch }: { watch: Watch }) {
  const formatPrice = usePrice();
  const past = [...(watch.prices ?? [])].reverse().slice(0, MOST_PRICES);
  if (past.length < 2) {
    return null;
  }
  return (
    <dl className="divide-y border-y text-sm">
      {past.map(({ at, price }) => (
        <div key={at} className="flex justify-between py-2">
          <dt className="text-muted-foreground">{date(at)}</dt>
          <dd>{formatPrice(price, watch.currency)}</dd>
        </div>
      ))}
    </dl>
  );
}

export const isBroken = (watch: Watch) => watch.state === 'broken';

/** A product whose price is read every day. */
export function WatchCard({ watch, onEdit }: { watch: Watch; onEdit: () => void }) {
  const { act } = useApp();
  const address = `/api/watches/${watch.id}`;
  return (
    <WantedCard
      title={watch.title}
      url={watch.url}
      picture={<ShopPicture id={watch.image} isTile />}
      price={<WatchPrice watch={watch} />}
      menu={
        <>
          {isBroken(watch) && (
            <DropdownMenuItem onClick={() => act('PATCH', address, { state: 'on' }, 'Reading')}>
              Try again
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>
          <DropdownMenuItem
            isDestructive
            onClick={() => act('DELETE', address, undefined, 'Deleted')}
          >
            Delete
          </DropdownMenuItem>
        </>
      }
    >
      <WatchFacts watch={watch} />
      <WatchStatus watch={watch} />
    </WantedCard>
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
  const alert =
    watch.target === undefined
      ? 'price alert'
      : `alert below ${formatPrice(watch.target, watch.currency)}`;
  return <p>{cap([describeSize(watch), alert].filter(Boolean).join(', '))}</p>;
}

function WatchStatus({ watch }: { watch: Watch }) {
  if (isBroken(watch) || watch.error) {
    return (
      <p className="text-destructive">
        {isBroken(watch) ? 'Price not readable' : 'Not read today'}
      </p>
    );
  }
  return watch.state === 'off' && <p>Paused</p>;
}

function WatchPrice({ watch }: { watch: Watch }) {
  if (watch.price !== undefined) {
    return (
      <ShopPrice price={watch.price} before={watch.prices?.[0]?.price} currency={watch.currency} />
    );
  }
  return !watch.error && watch.state === 'on' && <Spinner label="Reading" />;
}
