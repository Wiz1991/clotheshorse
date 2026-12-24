// The few that are worth showing, best first.
import type { Candidate } from './check-offers.ts';
import type { Comparison } from './compare-pictures.ts';

const MOST_FINDS = 5;
const MOST_ALIKE = 2;
const MOST_UNCONFIRMED = 2;

export interface Compared extends Candidate {
  /** Undefined when there was no picture to compare. */
  looks?: Comparison;
}

/** Turned down before counts against a piece, unless it looks as if it is theirs already. */
const isWorthShowing = ({ looks, isUnwanted }: Compared) =>
  looks?.verdict !== 'no' && (!isUnwanted || looks?.verdict === 'belongs');

const rank = ({ looks, isUnwanted, deal }: Compared) =>
  (looks?.verdict === 'belongs' ? 4 : 0) +
  (deal.verified ? 2 : 0) +
  (deal.was ? 1 : 0) -
  (isUnwanted ? 3 : 0);

/** At most five, two of a kind and two from one shop. Those without a confirmed price come last, and are two at most. */
export function chooseFinds(candidates: Compared[]): Compared[] {
  const count = new Map<string, number>();
  const hasRoom = (key: string, most: number) => (count.get(key) ?? 0) < most;
  const chosen: Compared[] = [];
  const isConfirmed = (candidate: Compared) => candidate.deal.priceConfirmed === true;
  const inOrder = candidates
    .filter(isWorthShowing)
    .sort((a, b) => +isConfirmed(b) - +isConfirmed(a) || rank(b) - rank(a));
  for (const candidate of inOrder) {
    const { deal } = candidate;
    const limits: [key: string, most: number][] = [
      ['all', MOST_FINDS],
      [`kind ${deal.item?.type}`, MOST_ALIKE],
      [`shop ${deal.shop}`, MOST_ALIKE],
      ...(isConfirmed(candidate) ? [] : [['unconfirmed', MOST_UNCONFIRMED] as [string, number]]),
    ];
    if (limits.every(([key, most]) => hasRoom(key, most))) {
      limits.forEach(([key]) => count.set(key, (count.get(key) ?? 0) + 1));
      chosen.push(candidate);
    }
  }
  return chosen;
}
