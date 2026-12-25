// Services that turned this deployment down: no credit left, a limit of the account, a wrong key. For a while the others are asked first, so that not every question starts with a refusal.
import { keyOf, type TextProvider } from './providers.ts';

const HALF_AN_HOUR = 18e5;
const until = new Map<string, number>();
/** Another key is another account. */
const accountOf = (from: TextProvider) => `${from} ${keyOf(from) ?? ''}`;

export const rememberTurnedDown = (from: TextProvider) =>
  until.set(accountOf(from), Date.now() + HALF_AN_HOUR);
export const isTurnedDown = (from: TextProvider) => (until.get(accountOf(from)) ?? 0) > Date.now();
