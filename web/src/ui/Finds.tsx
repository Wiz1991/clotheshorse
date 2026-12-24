// Finds in Wanted: a search through the shops for clothes that go with what is owned. It costs money, so it runs only when somebody presses the button.
import { useState } from 'react';
import type { Deal, FindsInfo, Refusal } from '../../../shared/types.ts';
import { useFindsInfo } from '../lib/finds.ts';
import { usePrice } from '../lib/price.ts';
import { useApp } from '../lib/store.tsx';
import { able, cap, when } from '../lib/words.ts';
import { Icon, Spinner } from './kit.tsx';
import { SearchPrefs } from './SearchPrefs.tsx';
import { ShopPic, shopLink } from './ShopBits.tsx';
import { Button } from './shadcn/button.tsx';

const REASONS: [Refusal, string][] = [
  ['style', 'Style'],
  ['colour', 'Colour'],
  ['fit', 'Fit'],
  ['price', 'Price'],
  ['have', 'Have one'],
];

export function Finds() {
  const { s, act } = useApp();
  const info = useFindsInfo();
  const [isAsked, setAsked] = useState(false);
  const [isStopping, setStopping] = useState(false);
  const [hasPrefs, setPrefs] = useState(false);
  const canSearch = able(s, 'search');
  const isSearching = isAsked || s.notices.some(notice => notice.key === 'deals:running');
  const finds = s.deals
    .filter(deal => deal.state === 'new')
    .sort((a, b) => (b.found ?? b.checked) - (a.found ?? a.checked));
  if (!canSearch && !finds.length) return null;

  const search = async () => {
    setAsked(true);
    await act('POST', '/api/deals/run');
    setAsked(false);
  };
  const stop = async () => {
    setStopping(true);
    await act('POST', '/api/deals/stop');
    setStopping(false);
  };
  return (
    <section aria-label="Finds">
      <div className="mb-3 flex min-h-11 items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-medium">Finds</h2>
          {info?.last && <p className="text-[13px] text-muted-foreground">{lastSearch(info.last)}</p>}
        </div>
        {canSearch && (
          <Button variant="ghost" size="icon" aria-label="Budget and shops" title="Budget and shops" onClick={() => setPrefs(true)}>
            <Icon k="sliders" size={18} />
          </Button>
        )}
        {canSearch && !isSearching && (
          <Button variant="outline" size="sm" onClick={search}>
            <Icon k="search" size={16} />
            {info?.last ? 'Find more' : 'Find clothes'}
          </Button>
        )}
        {isSearching && (
          <Button variant="outline" size="sm" disabled={isStopping} onClick={stop}>
            <Icon k="close" size={16} />
            Stop
          </Button>
        )}
      </div>
      {isSearching && (
        <div className="mb-5 bg-card p-4">
          <Spinner label="Searching shops. Takes a few minutes, you can leave." />
        </div>
      )}
      {finds.length > 0 && (
        <ul className="grid gap-x-4 max-sm:divide-y max-sm:border-t sm:grid-cols-3 sm:gap-y-8 lg:grid-cols-5">
          {finds.map(deal => <FindCard key={deal.id} deal={deal} />)}
        </ul>
      )}
      {!finds.length && !isSearching && <p className="text-sm text-muted-foreground">{emptyText(info)}</p>}
      {hasPrefs && <SearchPrefs s={s} close={() => setPrefs(false)} />}
    </section>
  );
}

const lastSearch = ({ at, usd }: NonNullable<FindsInfo['last']>) => {
  const cost = usd >= 0.01 ? `$${usd.toFixed(2)}` : 'under $0.01';
  return `Last search ${when(at)}, ${cost}`;
};
function emptyText(info: FindsInfo | null) {
  if (info?.last?.found === 0) return 'Nothing new in your size that goes with your clothes';
  if (info?.last?.found) return 'You went through them all';
  return 'Searches shops for clothes in your size that go with what you own';
}

/** One find: a card on a wide screen, a row on a phone. */
function FindCard({ deal }: { deal: Deal }) {
  const { act } = useApp();
  const [isAsking, setAsking] = useState(false);
  const link = shopLink(deal.url);
  const save = () => act('PATCH', `/api/deals/${deal.id}`, { state: 'saved' }, 'Saved');
  const refuse = (refused?: Refusal) => act('PATCH', `/api/deals/${deal.id}`, { state: 'hidden', refused }, 'Removed');
  return (
    <li className="flex min-w-0 flex-col gap-2.5 text-sm max-sm:py-3.5">
      <div className="flex flex-1 gap-3.5 sm:flex-col sm:gap-2">
        <a href={link} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className={`relative block h-34 w-28 shrink-0 bg-tile sm:aspect-[4/5] sm:h-auto sm:w-full [&>img]:absolute [&>img]:inset-0 [&>img]:object-contain [&>img]:mix-blend-multiply ${isAsking ? 'opacity-40' : ''}`}>
          <ShopPic id={deal.image} />
        </a>
        {isAsking ? <WhyNot pick={refuse} close={() => setAsking(false)} /> : <Facts deal={deal} link={link} />}
      </div>
      {!isAsking && (
        <div className="flex gap-1.5">
          <Button variant="outline" size="sm" className="flex-1" aria-label={`Save ${deal.title}`} onClick={save}>Save</Button>
          <Button variant="outline" size="sm" className="flex-1" aria-label={`Not this: ${deal.title}`} onClick={() => setAsking(true)}>Not this</Button>
        </div>
      )}
    </li>
  );
}

function Facts({ deal, link }: { deal: Deal; link?: string }) {
  const price = usePrice();
  const isPriceKnown = deal.priceConfirmed ?? deal.verified;
  return (
    <div className="min-w-0 flex-1">
      <a href={link} target="_blank" rel="noopener noreferrer" className="line-clamp-2 font-medium no-underline hover:underline">{deal.title}</a>
      <p>
        {price(deal.price, deal.currency)}{' '}
        {deal.was !== undefined && deal.was > deal.price && (
          <s className="text-muted-foreground"><span className="sr-only">Before </span>{price(deal.was, deal.currency)}</s>
        )}{' '}
        <span className="text-muted-foreground">{deal.shop}</span>
      </p>
      {!isPriceKnown && <Unknown>Price not confirmed</Unknown>}
      {deal.size && deal.inStock ? <p>{deal.size} in stock</p> : <Unknown>Size not confirmed</Unknown>}
      <p className="text-muted-foreground">{cap(deal.reasons?.[0] ?? deal.why).replace(/\.$/, '')}</p>
    </div>
  );
}

const Unknown = ({ children }: { children: string }) => (
  <p className="flex items-center gap-1.5 text-muted-foreground">
    <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded-full border border-current text-[11px]">?</span>
    {children}
  </p>
);

function WhyNot({ pick, close }: { pick: (refused?: Refusal) => void; close: () => void }) {
  return (
    <div role="group" aria-label="Why not?" className="min-w-0 flex-1" onKeyDown={event => event.key === 'Escape' && close()}>
      <p className="mb-2 font-medium">Why not?</p>
      <div className="flex flex-wrap gap-1.5">
        {REASONS.map(([refused, label], index) => (
          <Button key={refused} variant="outline" size="sm" autoFocus={index === 0} onClick={() => pick(refused)}>{label}</Button>
        ))}
        <Button variant="outline" size="sm" onClick={() => pick()}>Skip</Button>
      </div>
    </div>
  );
}
