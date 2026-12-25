import { useState } from 'react';
import type { Deal, Refusal } from '../../../../shared/types.ts';
import { ShopPicture } from '../../components/RemotePicture.tsx';

import { Button } from '../../components/ui/button.tsx';
import { dropFullStop } from '../../lib/drop-full-stop.ts';
import { usePrice } from '../../lib/price.ts';
import { getShopLink } from '../../lib/shop-link.ts';
import { useApp } from '../../lib/store.tsx';
import { cap } from '../../lib/words.ts';

const REASONS: [Refusal, string][] = [
  ['style', 'Style'],
  ['colour', 'Colour'],
  ['fit', 'Fit'],
  ['price', 'Price'],
  ['have', 'Have one'],
];

/** One find: a card on a wide screen, a row on a phone. */
export function FindCard({ deal }: { deal: Deal }) {
  const { act } = useApp();
  const [isAsking, setIsAsking] = useState(false);
  const link = getShopLink(deal.url);
  const address = `/api/deals/${deal.id}`;
  const save = () => act('PATCH', address, { state: 'saved' }, 'Saved');
  const refuse = (refused?: Refusal) =>
    act('PATCH', address, { state: 'hidden', refused }, 'Removed');
  return (
    <li className="flex min-w-0 flex-col gap-2.5 text-sm max-sm:py-3.5">
      <div className="flex flex-1 gap-3.5 sm:flex-col sm:gap-2">
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          aria-hidden="true"
          className={`relative block h-34 w-28 shrink-0 bg-tile sm:aspect-[4/5] sm:h-auto sm:w-full [&>img]:absolute [&>img]:inset-0 [&>img]:object-contain [&>img]:mix-blend-multiply ${isAsking ? 'opacity-40' : ''}`}
        >
          <ShopPicture id={deal.image} />
        </a>
        {isAsking ? (
          <RefusalReasons onPick={refuse} close={() => setIsAsking(false)} />
        ) : (
          <FindFacts deal={deal} link={link} />
        )}
      </div>
      {!isAsking && (
        <div className="flex gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            aria-label={`Save ${deal.title}`}
            onClick={save}
          >
            Save
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            aria-label={`Not this: ${deal.title}`}
            onClick={() => setIsAsking(true)}
          >
            Not this
          </Button>
        </div>
      )}
    </li>
  );
}

function FindFacts({ deal, link }: { deal: Deal; link?: string }) {
  const formatPrice = usePrice();
  const isPriceKnown = deal.priceConfirmed ?? deal.verified;
  return (
    <div className="min-w-0 flex-1">
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className="line-clamp-2 font-medium no-underline hover:underline"
      >
        {deal.title}
      </a>
      <p>
        {formatPrice(deal.price, deal.currency)}{' '}
        {deal.was !== undefined && deal.was > deal.price && (
          <s className="text-muted-foreground">
            <span className="sr-only">Before </span>
            {formatPrice(deal.was, deal.currency)}
          </s>
        )}{' '}
        <span className="text-muted-foreground">{deal.shop}</span>
      </p>
      {!isPriceKnown && <UnknownFact>Price not confirmed</UnknownFact>}
      {deal.size && deal.inStock ? (
        <p>{deal.size} in stock</p>
      ) : (
        <UnknownFact>Size not confirmed</UnknownFact>
      )}
      <p className="text-muted-foreground">{dropFullStop(cap(deal.reasons?.[0] ?? deal.why))}</p>
    </div>
  );
}

const UnknownFact = ({ children }: { children: string }) => (
  <p className="flex items-center gap-1.5 text-muted-foreground">
    <span
      aria-hidden="true"
      className="grid size-4 shrink-0 place-items-center rounded-full border border-current text-[11px]"
    >
      ?
    </span>
    {children}
  </p>
);

interface RefusalReasonsProps {
  onPick: (refused?: Refusal) => void;
  close: () => void;
}

/** The answer teaches the next search. Skipping it removes the find all the same. */
const RefusalReasons = ({ onPick, close }: RefusalReasonsProps) => (
  <div
    role="group"
    aria-label="Why not?"
    className="min-w-0 flex-1"
    onKeyDown={event => event.key === 'Escape' && close()}
  >
    <p className="mb-2 font-medium">Why not?</p>
    <div className="flex flex-wrap gap-1.5">
      {REASONS.map(([reason, label], index) => (
        <Button
          key={reason}
          variant="outline"
          size="sm"
          autoFocus={index === 0}
          onClick={() => onPick(reason)}
        >
          {label}
        </Button>
      ))}
      <Button variant="outline" size="sm" onClick={() => onPick()}>
        Skip
      </Button>
    </div>
  </div>
);
