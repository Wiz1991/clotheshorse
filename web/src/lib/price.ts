// Prices in the currency chosen in Settings.
import type { State } from '../../../shared/types.ts';
import { convert } from '../../../shared/logic.ts';
import { useApp } from './store.tsx';
import { money } from './words.ts';

type S = Pick<State, 'settings' | 'rates'>;
/** Without a rate for it, a price is shown as it was paid. */
export const priceIn = (s: S, v: number, c?: string) => { const own = s.settings.currency, x = convert(v, c ?? own, own, s.rates); return x === null ? money(v, c) : money(x, own); };
/** The price as it was paid, when that is not what is shown. */
export const paidIn = (s: S, v: number, c?: string) => c && c !== s.settings.currency && convert(v, c, s.settings.currency, s.rates) !== null ? money(v, c) : '';
export function usePrice() { const { s } = useApp(); return (v: number, c?: string) => priceIn(s, v, c); }
