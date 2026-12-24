import { PlaceSearch } from '../../../components/PlaceSearch.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import type { Place } from '../../../lib/place.ts';
import { useApp } from '../../../lib/store.tsx';
import { currencyOf } from '../../../lib/world.ts';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { findIntegration, type SettingsPatch } from './setting-types.ts';
import { useSaveSettings } from './use-save-settings.ts';

/** A town in another country changes the country and the money with it. */
function buildTownPatch({ name, lat, lon, code }: Place, country: string): SettingsPatch {
  const place = { name, lat, lon };
  const currency = code && currencyOf(code);
  return currency && code !== country ? { place, country: code, currency } : { place };
}

export function TownSheet({ close }: { close: () => void }) {
  const { s: state } = useApp();
  const save = useSaveSettings();
  const { place, country } = state.settings;
  const weather = findIntegration(state.integrations, 'weather');
  const choose = async (town: Place) => {
    if (await save(buildTownPatch(town, country))) {
      close();
    }
  };
  const remove = async () => {
    if (await save({ place: null }, 'Removed')) {
      close();
    }
  };
  return (
    <Sheet title="Your town" close={close}>
      {place && (
        <SettingRows>
          <SettingRow
            title={place.name}
            note={weather?.state === 'error' ? weather.detail : undefined}
          >
            <SettingButton label={`Remove ${place.name}`} onClick={remove}>
              Remove
            </SettingButton>
          </SettingRow>
        </SettingRows>
      )}
      <PlaceSearch onPick={choose} hasSuggestion={!place} hasAutoFocus={!place} />
    </Sheet>
  );
}
