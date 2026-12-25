// Finds in Wanted: a search through the shops for clothes that go with what is owned. It costs money, so it runs only when somebody presses the button.
import { type KeyboardEvent, useState } from 'react';
import type { FindsInfo } from '../../../../shared/types.ts';
import { type Settings } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { FIELD_BOX, FIELD_HEIGHT } from '../../components/ui/field-classes.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useFindsInfo } from '../../lib/finds.ts';
import { useApp } from '../../lib/store.tsx';
import { able, when } from '../../lib/words.ts';
import { NumberInput } from '../garment/form/NumberInput.tsx';
import { FindCard } from './FindCard.tsx';
import { sortNewestFirst } from './sort-deals.ts';

// How the search for clothes looks: what it may cost, and which shops come first. Country, department and sizes are under You.

const LONGEST_NAME = 80;
const MOST_SHOPS = 40;

/** "https://www.arket.com/men" becomes "arket.com". */
const cleanShopName = (text: string) =>
  text
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/.*$/, '')
    .slice(0, LONGEST_NAME);

/** The list of shops, and the name that is being typed for it. */
function useShopList(saved: string[]) {
  const [shops, setShops] = useState(saved);
  const [typed, setTyped] = useState('');
  /** Gives back the list with what was typed, so that Save does not lose a name nobody pressed Add for. */
  const add = () => {
    const shop = cleanShopName(typed);
    setTyped('');
    const isListed = shops.some(other => other.toLowerCase() === shop.toLowerCase());
    if (!shop || isListed) {
      return shops;
    }
    const longer = [...shops, shop].slice(0, MOST_SHOPS);
    setShops(longer);
    return longer;
  };
  const remove = (shop: string) => setShops(shops.filter(other => other !== shop));
  return { shops, typed, setTyped, add, remove };
}

interface SearchPreferencesProps {
  settings: Settings;
  close: () => void;
}

function SearchPreferences({ settings, close }: SearchPreferencesProps) {
  const { act } = useApp();
  const [budget, setBudget] = useState(settings.budget);
  const [isSaving, setIsSaving] = useState(false);
  const list = useShopList(settings.shops);
  const save = async () => {
    const shops = list.add();
    setIsSaving(true);
    // null clears the budget on the server
    const answer = await act('PATCH', '/api/settings', { budget: budget || null, shops }, 'Saved');
    setIsSaving(false);
    if (answer) {
      close();
    }
  };
  return (
    <Sheet title="Budget and shops" close={close}>
      <form
        className="grid gap-5"
        onSubmit={event => {
          event.preventDefault();
          save();
        }}
      >
        <div className="w-1/2">
          <Field label={`Max price, ${settings.currency}`}>
            <NumberInput
              className={FIELD_BOX}
              value={budget}
              onChange={setBudget}
              placeholder="No limit"
            />
          </Field>
        </div>
        <ShopList list={list} />
        <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-background px-5 py-3">
          <Button type="button" variant="outline" size="sm" onClick={close}>
            Cancel
          </Button>
          <Button size="sm" disabled={isSaving}>
            Save
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

function ShopList({ list }: { list: ReturnType<typeof useShopList> }) {
  /** Enter adds the shop and does not send the form. */
  const addOnEnter = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      list.add();
    }
  };
  return (
    <div className="grid gap-2">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Field label="Shops first">
            <Input
              value={list.typed}
              maxLength={LONGEST_NAME}
              autoComplete="off"
              autoCapitalize="none"
              placeholder="arket.com"
              className={FIELD_HEIGHT}
              onChange={event => list.setTyped(event.target.value)}
              onKeyDown={addOnEnter}
            />
          </Field>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => list.add()}>
          Add
        </Button>
      </div>
      {list.shops.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {list.shops.map(shop => (
            <ShopChip key={shop} shop={shop} onRemove={() => list.remove(shop)} />
          ))}
        </div>
      )}
    </div>
  );
}

const ShopChip = ({ shop, onRemove }: { shop: string; onRemove: () => void }) => (
  <span className="inline-flex h-11 items-center rounded-md border pl-3 text-sm pointer-fine:h-9">
    {shop}
    <button
      type="button"
      className="-my-px grid h-11 w-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9"
      aria-label={`Remove ${shop}`}
      onClick={onRemove}
    >
      <Icon name="close" size={14} />
    </button>
  </span>
);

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
