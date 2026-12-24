// What prices are worth in the currency somebody chose. A price keeps the currency it was paid in; only what is shown is converted.
// The rates are the reference rates of the European Central Bank, new every working day around 16:00 and without a key.

import type { Rates } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';

const HALF_DAY = 12 * 36e5;
const down = () =>
  new Fail(
    502,
    'rates_down',
    'The exchange rates did not come. Prices are shown as they were paid.',
  );
let last: { v?: Rates; tried: number; busy?: Promise<Rates> } = { tried: 0 }; // the same for everybody on this server
export const readRates = (xml: string): Record<string, number> =>
  Object.fromEntries(
    [...xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)]
      .map(m => [m[1], +m[2]] as const)
      .filter(x => x[1] > 0),
  );
async function fetchRates(): Promise<Rates> {
  let t: string;
  try {
    const r = await fetch(
      process.env.RATES_URL || 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml',
      { signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'dresser' } },
    );
    if (!r.ok) {
      throw down();
    }
    t = await r.text();
  } catch {
    throw down();
  }
  const of = readRates(t);
  if (Object.keys(of).length < 5) {
    throw down();
  }
  return { at: Date.now(), of };
}
/** Is there a price in another currency, and are the rates on file missing or old? */
export function needsRates({ store }: Dresser): boolean {
  const own = store.settings().currency;
  const had = store.kv<Rates>('rates');
  const other = (x: { price?: number; currency?: string }) =>
    x.price !== undefined && !!x.currency && x.currency !== own;
  return (
    (!had || Date.now() - had.at > HALF_DAY) &&
    Date.now() - last.tried > (last.v ? 0 : 10 * 6e4) &&
    (store.all('item').some(other) ||
      store.all('deal').some(other) ||
      store.all('watch').some(other))
  );
}
export async function refreshRates({ store }: Dresser) {
  if (!last.v || Date.now() - last.v.at > HALF_DAY) {
    last.tried = Date.now();
    last.v = await (last.busy ??= fetchRates().finally(() => {
      last.busy = undefined;
    }));
  }
  store.change(() => store.setKv('rates', last.v));
}
/** For tests. */
export const forgetRates = () => {
  last = { tried: 0 };
};
