import { LANGUAGES, type Language, languageName } from '../../../../../shared/languages.ts';
import { useApp } from '../../../lib/store.tsx';
import { able } from '../../../lib/words.ts';
import { countries, currencies, currencyOf } from '../../../lib/world.ts';
import { SettingInput, SettingSelect, SettingSwitch } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { ThemeRow } from './ThemeRow.tsx';
import { useSaveSettings } from './use-save-settings.ts';

const LANGUAGE_NAMES = LANGUAGES.map((code): [string, string] => [code, languageName(code)]).sort(
  ([, one], [, other]) => one.localeCompare(other),
);

export function GeneralSettings() {
  const { s: state } = useApp();
  const save = useSaveSettings();
  const { name, country, currency, language, flatAuto } = state.settings;
  return (
    <SettingRows>
      <SettingRow title="Name">
        <SettingInput
          label="Name"
          value={name ?? ''}
          onSave={typed => save({ name: typed || null })}
          autoComplete="given-name"
          maxLength={60}
        />
      </SettingRow>
      <ThemeRow />
      <SettingRow title="Language" note="For names and colours of clothes">
        <SettingSelect
          label="Language"
          value={language}
          onChange={code => save({ language: code as Language })}
          options={LANGUAGE_NAMES}
        />
      </SettingRow>
      <SettingRow title="Country">
        <SettingSelect
          label="Country"
          value={country}
          onChange={code => save({ country: code, currency: currencyOf(code) ?? currency })}
          options={countries(country)}
        />
      </SettingRow>
      <SettingRow title="Currency">
        <SettingSelect
          label="Currency"
          value={currency}
          onChange={code => save({ currency: code })}
          options={currencies(currency)}
        />
      </SettingRow>
      {able(state, 'pictures') && (
        <SettingRow title="Product pictures" note="Made for new clothes when the shop has none">
          <SettingSwitch
            label="Product pictures"
            isOn={flatAuto}
            onChange={isOn => save({ flatAuto: isOn })}
          />
        </SettingRow>
      )}
    </SettingRows>
  );
}
