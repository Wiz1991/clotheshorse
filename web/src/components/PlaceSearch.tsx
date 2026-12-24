// Type a town, pick it from the list. Used by the settings and the welcome steps.
import { useId } from 'react';
import type { Place } from '../lib/place.ts';
import { Button } from './ui/button.tsx';
import { Input } from './ui/input.tsx';
import { useNearbyTown, usePlaceSearch } from './use-place-search.ts';

function describeRegion({ name, region, country }: Place) {
  return [region !== name && region, country].filter(Boolean).join(', ');
}

export interface PlaceSearchProps {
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
