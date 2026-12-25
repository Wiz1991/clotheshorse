import { useState } from 'react';
import type { Watch } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { FIELD_BOX, FIELD_HEIGHT } from '../../components/ui/field-classes.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { usePrice } from '../../lib/price.ts';
import { completeLink, looksLikeLink } from '../../lib/shop-link.ts';
import { useApp } from '../../lib/store.tsx';
import { cap, date } from '../../lib/words.ts';
import { NumberInput } from '../garment/form/NumberInput.tsx';
import { ShopRowMenu, ShopRowPicture, ShopRowPrice, ShopRowTitle } from './ShopRow.tsx';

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
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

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
      setError('Paste a product link');
      return;
    }
    setIsSaving(true);
    const answer = await (watch ? sendChange(watch.id) : sendNew());
    setIsSaving(false);
    if (answer) {
      close();
    }
  };
  const changeUrl = (text: string) => {
    setUrl(text);
    setError('');
  };
  return { url, changeUrl, size, setSize, target, setTarget, isSaving, error, save };
}

function PriceAlertSheet({ watch, close }: PriceAlertSheetProps) {
  const { s: state } = useApp();
  const form = usePriceAlertForm({ watch, close });
  return (
    <Sheet title={watch ? 'Edit price alert' : 'Add price alert'} close={close}>
      <form
        noValidate
        className="grid gap-5"
        onSubmit={event => {
          event.preventDefault();
          form.save();
        }}
      >
        {watch ? (
          <p className="text-sm">{watch.title}</p>
        ) : (
          <LinkField url={form.url} error={form.error} onChange={form.changeUrl} />
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Size">
            <Input
              value={form.size}
              maxLength={40}
              autoComplete="off"
              placeholder="Any"
              className={FIELD_HEIGHT}
              onChange={event => form.setSize(event.target.value)}
            />
          </Field>
          <Field label={`Below, ${watch?.currency ?? state.settings.currency}`}>
            <NumberInput
              className={FIELD_BOX}
              value={form.target}
              onChange={form.setTarget}
              placeholder="Any drop"
            />
          </Field>
        </div>
        {watch && <PastPrices watch={watch} />}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={close}>
            Cancel
          </Button>
          <Button size="sm" disabled={form.isSaving}>
            {form.isSaving ? <Spinner label="Saving" /> : 'Save'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

interface LinkFieldProps {
  url: string;
  error: string;
  onChange: (url: string) => void;
}

const LinkField = ({ url, error, onChange }: LinkFieldProps) => (
  <div>
    <Field label="Product link">
      <Input
        type="url"
        inputMode="url"
        autoComplete="off"
        autoFocus
        placeholder="https://shop.com/product"
        maxLength={2000}
        className={FIELD_HEIGHT}
        aria-invalid={!!error}
        value={url}
        onChange={event => onChange(event.target.value)}
      />
    </Field>
    {error && (
      <p className="mt-1.5 text-[13px] text-destructive" role="alert">
        {error}
      </p>
    )}
  </div>
);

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
