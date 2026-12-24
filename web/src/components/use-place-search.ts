import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { findPlaces, type Place } from '../lib/place.ts';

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

export function useNearbyTown(isWanted?: boolean) {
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

export function usePlaceSearch(onPick: (place: Place) => void) {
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
