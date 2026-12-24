// Amounts in another currency.
import type { Rates } from './types.ts';

/** How many decimals a currency has. */
const decimalsOf = (currency: string) => {
  try {
    return (
      new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
};
/** An amount in another currency, or null when there is no rate for one of the two. */
export function convert(
  amount: number,
  from: string,
  to: string,
  rates?: Rates | null,
): number | null {
  if (from === to) {
    return amount;
  }
  const rateOf = (currency: string) => (currency === 'EUR' ? 1 : rates?.of[currency]);
  const fromRate = rateOf(from);
  const toRate = rateOf(to);
  if (!rates || !fromRate || !toRate) {
    return null;
  }
  const smallest = 10 ** decimalsOf(to);
  return Math.round((amount / fromRate) * toRate * smallest) / smallest;
}
