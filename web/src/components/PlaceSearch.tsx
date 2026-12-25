// Type a town, pick it from the list. Used by the settings and the welcome steps.
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import type { Place } from '../lib/place.ts';
import { findPlaces } from '../lib/place.ts';
import { Button } from './ui/button.tsx';
import { Input } from './ui/input.tsx';

const MOST_PLACES = 6;
const SHORTEST_QUERY = 2;
/** So that not every letter is a question to the server. */
const TYPING_PAUSE = 220;

/** The town this device's clock is set to, for example London. Close enough to offer, never to assume. */
function getClockTown() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (/^(Etc|UTC|GMT)/.test(zone ?? 'UTC')) {
    return '';
  }
  return zone.split('/').at(-1)!.replaceAll('_', ' ');
}

function useNearbyTown(isWanted?: boolean) {
  const [town, setTown] = useState<Place | null>(null);
  useEffect(() => {
    const name = isWanted && getClockTown();
    if (name) {
      findPlaces(name).then(
        places => setTown(places[0] ?? null),
        () => {
          /* only an offer: without it they type */
        },
      );
    }
  }, [isWanted]);
  return town;
}

function usePlaceSearch(onPick: (place: Place) => void) {
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const isFirst = useRef(true);
  const isPickWaiting = useRef(false);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    const name = query.trim();
    isPickWaiting.current = false;
    setError('');
    if (name.length < SHORTEST_QUERY) {
      setPlaces(null);
      setIsBusy(false);
      return;
    }
    const request = new AbortController();
    const show = (found: Place[]) => {
      setPlaces(found.slice(0, MOST_PLACES));
      setSelected(0);
      setIsBusy(false);
      if (isPickWaiting.current && found[0]) {
        onPick(found[0]);
      }
    };
    const fail = (problem: Error) => {
      if (problem.name !== 'AbortError') {
        setPlaces(null); // those of an earlier name must not be picked for this one
        setError(problem.message);
        setIsBusy(false);
      }
    };
    setIsBusy(true);
    const timer = setTimeout(() => findPlaces(name, request.signal).then(show, fail), TYPING_PAUSE);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [query]);

  /** Typed but not tapped: the marked match, or the first one as soon as the list is there. */
  const pickSelected = () => {
    if (isBusy) {
      isPickWaiting.current = true;
    } else if (places?.length) {
      onPick(places[selected]);
    }
  };
  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      pickSelected();
      return;
    }
    if (!places?.length || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) {
      return;
    }
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : places.length - 1;
    setSelected(current => (current + step) % places.length);
  };
  return {
    query,
    setQuery,
    places,
    selected,
    setSelected,
    error,
    isBusy,
    pickSelected,
    handleKey,
  };
}

function describeRegion({ name, region, country }: Place) {
  return [region !== name && region, country].filter(Boolean).join(', ');
}

interface PlaceSearchProps {
  onPick: (place: Place) => void;
  /** Offers the town of this device's clock. */
  hasSuggestion?: boolean;
  hasAutoFocus?: boolean;
}

export function PlaceSearch({ onPick, hasSuggestion, hasAutoFocus }: PlaceSearchProps) {
  const id = useId();
  const nearby = useNearbyTown(hasSuggestion);
  const search = usePlaceSearch(onPick);
  const { query, places, selected, error, isBusy } = search;
  const hasPlaces = !!places?.length;
  return (
    <div className="grid justify-items-start gap-3">
      <div className="flex w-full items-center gap-2">
        <Input
          value={query}
          onChange={event => search.setQuery(event.target.value)}
          onKeyDown={search.handleKey}
          aria-label="Town"
          placeholder="Town"
          className="h-11"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          autoFocus={hasAutoFocus}
          role="combobox"
          aria-expanded={hasPlaces}
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={hasPlaces ? `${id}-${selected}` : undefined}
        />
        {query.trim().length > 1 && (
          <Button
            type="button"
            variant="outline"
            disabled={!isBusy && !hasPlaces}
            onClick={search.pickSelected}
          >
            Save
          </Button>
        )}
      </div>
      {hasPlaces && (
        <ul id={id} role="listbox" aria-label="Places" className="w-full divide-y border-y">
          {places.map((place, index) => (
            <li
              key={`${place.lat},${place.lon}`}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === selected}
              onClick={() => onPick(place)}
              onPointerMove={() => search.setSelected(index)}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-4 px-3 py-2 text-sm aria-selected:bg-muted"
            >
              <span>{place.name}</span>
              <span className="text-right text-[13px] text-muted-foreground">
                {describeRegion(place)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {places && !hasPlaces && !isBusy && (
        <p className="text-sm text-muted-foreground" role="status">
          No town found
        </p>
      )}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {nearby && !query && <NearbyTown town={nearby} onPick={onPick} />}
    </div>
  );
}

function NearbyTown({ town, onPick }: { town: Place; onPick: (place: Place) => void }) {
  const region = describeRegion(town);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="max-w-full"
      onClick={() => onPick(town)}
    >
      <span className="truncate">
        {town.name}
        {region && `, ${region}`}
      </span>
    </Button>
  );
}
