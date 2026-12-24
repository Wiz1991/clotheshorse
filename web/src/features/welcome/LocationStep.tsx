import { PlaceSearch } from '../../components/PlaceSearch.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import type { Welcome } from './use-welcome.ts';

/** Browsers only tell where somebody is over https. */
const canLocate = () => isSecureContext && 'geolocation' in navigator;

export function LocationStep({ welcome }: { welcome: Welcome }) {
  const { s: state } = useApp();
  const { place } = state.settings;
  return (
    <>
      {place && (
        <p className="flex items-center gap-2 text-sm">
          <Icon name="ok" size={16} />
          {place.name}
        </p>
      )}
      <PlaceSearch onPick={welcome.savePlace} hasSuggestion={!place} />
      {canLocate() && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="justify-self-start"
          disabled={welcome.isBusy}
          onClick={welcome.locate}
        >
          {welcome.isLocating ? 'Locating' : 'Use location'}
        </Button>
      )}
    </>
  );
}
