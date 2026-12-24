// Prices in the currency chosen in Settings.
import { convert } from '../../../shared/logic.ts';
import type { State } from '../../../shared/types.ts';
import { useApp } from './store.tsx';
import { money } from './words.ts';

type Currencies = Pick<State, 'settings' | 'rates'>;

/** Without a rate for it, a price is shown as it was paid. */
export function formatPrice({ settings, rates }: Currencies, price: number, currency?: string) {
  const shown = settings.currency;
  const converted = convert(price, currency ?? shown, shown, rates);
  return converted === null ? money(price, currency) : money(converted, shown);
}

/** The price as it was paid, when that is not what is shown. */
export function formatPaidPrice({ settings, rates }: Currencies, price: number, currency?: string) {
  const isConverted =
    currency &&
    currency !== settings.currency &&
    convert(price, currency, settings.currency, rates) !== null;
  return isConverted ? money(price, currency) : '';
}

export function usePrice() {
  const { s: state } = useApp();
  return (price: number, currency?: string) => formatPrice(state, price, currency);
}

// The old names, for the files that still import them.
export { formatPaidPrice as paidIn, formatPrice as priceIn };
