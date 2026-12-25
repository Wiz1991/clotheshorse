// Type a town, pick it from the list. Used by the settings and the welcome steps.
import { Autocomplete } from '@base-ui/react/autocomplete';
import { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn.ts';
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

type Answer = { places: Place[]; error?: string };

/** What fits the name, a moment after it was typed. Null while there is no answer to it. */
function usePlaces(name: string) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  useEffect(() => {
    setAnswer(null);
    if (name.length < SHORTEST_QUERY) {
      return;
    }
    const request = new AbortController();
    const timer = setTimeout(
      () =>
        findPlaces(name, request.signal).then(
          places => setAnswer({ places: places.slice(0, MOST_PLACES) }),
          (problem: Error) =>
            problem.name !== 'AbortError' && setAnswer({ places: [], error: problem.message }),
        ),
      TYPING_PAUSE,
    );
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [name]);
  return answer;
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
  const nearby = useNearbyTown(hasSuggestion);
  const [query, setQuery] = useState('');
  const marked = useRef<Place | undefined>(undefined);
  const isPickWaiting = useRef(false);
  const name = query.trim();
  const answer = usePlaces(name);
  const places = answer?.places ?? [];
  /** Typed but not tapped: the marked match, or the first one as soon as the list is there. */
  const pickMarked = () => {
    const place = marked.current ?? places[0];
    isPickWaiting.current = !answer;
    if (place) {
      onPick(place);
    }
  };
  useEffect(() => {
    if (answer && isPickWaiting.current) {
      pickMarked();
    }
  }, [answer]);
  return (
    <Autocomplete.Root
      inline
      open
      autoHighlight="always"
      mode="none"
      items={places}
      itemToStringValue={place => place.name}
      value={query}
      onValueChange={(text, { reason }) => {
        if (reason !== 'item-press') {
          isPickWaiting.current = false;
          setQuery(text);
        }
      }}
      onItemHighlighted={place => {
        marked.current = place;
      }}
    >
      <div className="grid justify-items-start gap-3">
        <div className="flex w-full items-center gap-2">
          <Autocomplete.Input
            render={<Input className="h-11" />}
            onKeyDown={event => {
              if (event.key === 'Enter' && !places.length) {
                event.preventDefault();
                pickMarked();
              }
            }}
            aria-label="Town"
            placeholder="Town"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            autoFocus={hasAutoFocus}
          />
          {name.length >= SHORTEST_QUERY && (
            <Button variant="outline" disabled={answer?.places.length === 0} onClick={pickMarked}>
              Save
            </Button>
          )}
        </div>
        <Autocomplete.List aria-label="Places" className="w-full divide-y border-y empty:hidden">
          {(place: Place) => (
            <Autocomplete.Item
              key={`${place.lat},${place.lon}`}
              value={place}
              onClick={() => onPick(place)}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-4 px-3 py-2 text-sm data-highlighted:bg-muted"
            >
              <span>{place.name}</span>
              <span className="text-right text-[13px] text-muted-foreground">
                {describeRegion(place)}
              </span>
            </Autocomplete.Item>
          )}
        </Autocomplete.List>
        {answer && !places.length && (
          <p
            className={cn('text-sm', answer.error ? 'text-destructive' : 'text-muted-foreground')}
            role={answer.error ? 'alert' : 'status'}
          >
            {answer.error ?? 'No town found'}
          </p>
        )}
        {nearby && !query && <NearbyTown town={nearby} onPick={onPick} />}
      </div>
    </Autocomplete.Root>
  );
}

function NearbyTown({ town, onPick }: { town: Place; onPick: (place: Place) => void }) {
  const region = describeRegion(town);
  return (
    <Button variant="outline" size="sm" className="max-w-full" onClick={() => onPick(town)}>
      <span className="truncate">
        {town.name}
        {region && `, ${region}`}
      </span>
    </Button>
  );
}
