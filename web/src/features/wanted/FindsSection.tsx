// Finds in Wanted: a search through the shops for clothes that go with what is owned. It costs money, so it runs only when somebody presses the button.
import { useState } from 'react';
import type { FindsInfo } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useFindsInfo } from '../../lib/finds.ts';
import { useApp } from '../../lib/store.tsx';
import { able, when } from '../../lib/words.ts';
import { FindCard } from './FindCard.tsx';
import { SearchPreferences } from './SearchPreferences.tsx';
import { sortNewestFirst } from './sort-deals.ts';

export function FindsSection() {
  const { s: state } = useApp();
  const info = useFindsInfo();
  const search = useShopSearch();
  const [hasPreferences, setHasPreferences] = useState(false);
  const canSearch = able(state, 'search');
  const finds = sortNewestFirst(state.deals.filter(deal => deal.state === 'new'));
  if (!canSearch && !finds.length) {
    return null;
  }
  return (
    <section aria-label="Finds">
      <div className="mb-3 flex min-h-11 items-center gap-3">
        <FindsTitle last={info?.last} />
        {canSearch && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Budget and shops"
            title="Budget and shops"
            onClick={() => setHasPreferences(true)}
          >
            <Icon name="sliders" size={18} />
          </Button>
        )}
        <SearchButtons search={search} canSearch={canSearch} hasSearched={!!info?.last} />
      </div>
      {search.isSearching && (
        <div className="mb-5 bg-card p-4">
          <Spinner label="Searching shops. Takes a few minutes, you can leave." />
        </div>
      )}
      {finds.length > 0 && (
        <MovingList className="grid gap-x-4 max-sm:divide-y max-sm:border-t sm:grid-cols-3 sm:gap-y-8 lg:grid-cols-5">
          {finds.map(deal => (
            <FindCard key={deal.id} deal={deal} />
          ))}
        </MovingList>
      )}
      {!finds.length && !search.isSearching && (
        <EmptyState title={describeEmpty(info)} drawing={info?.last ? 'searched' : 'parcels'} />
      )}
      {hasPreferences && (
        <SearchPreferences settings={state.settings} close={() => setHasPreferences(false)} />
      )}
    </section>
  );
}

/** The search runs on the server and goes on when this page is left. */
function useShopSearch() {
  const { s: state, act } = useApp();
  const [isAsked, setIsAsked] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const isSearching = isAsked || state.notices.some(notice => notice.key === 'deals:running');
  const start = async () => {
    setIsAsked(true);
    await act('POST', '/api/deals/run');
    setIsAsked(false);
  };
  const stop = async () => {
    setIsStopping(true);
    await act('POST', '/api/deals/stop');
    setIsStopping(false);
  };
  return { isSearching, isStopping, start, stop };
}

const FindsTitle = ({ last }: { last: FindsInfo['last'] }) => (
  <div className="min-w-0 flex-1">
    <h2 className="text-base font-medium">Finds</h2>
    {last && <p className="text-[13px] text-muted-foreground">Last search {when(last.at)}</p>}
  </div>
);

interface SearchButtonsProps {
  search: ReturnType<typeof useShopSearch>;
  canSearch: boolean;
  hasSearched: boolean;
}

/** Starts the search, or stops the one that runs. Two buttons, so that a second tap on the first does not stop it. */
const SearchButtons = ({ search, canSearch, hasSearched }: SearchButtonsProps) => (
  <>
    {canSearch && !search.isSearching && (
      <Button variant="outline" size="sm" onClick={search.start}>
        <Icon name="search" size={16} />
        {hasSearched ? 'Find more' : 'Find clothes'}
      </Button>
    )}
    {search.isSearching && (
      <Button variant="outline" size="sm" disabled={search.isStopping} onClick={search.stop}>
        <Icon name="close" size={16} />
        Stop
      </Button>
    )}
  </>
);

function describeEmpty(info: FindsInfo | null) {
  if (info?.last?.found === 0) {
    return 'Nothing new in your size that goes with your clothes';
  }
  if (info?.last?.found) {
    return 'You went through them all';
  }
  return 'Searches shops for clothes in your size that go with what you own';
}
