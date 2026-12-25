import { useState } from 'react';
import { LANGUAGES, type Language, languageName } from '../../../../../shared/languages.ts';
import { SegmentedControl } from '../../../components/ui/SegmentedControl.tsx';
import { useApp } from '../../../lib/store.tsx';
import { able } from '../../../lib/words.ts';
import { countries, currencies, currencyOf } from '../../../lib/world.ts';
import { SettingInput, SettingSelect, SettingSwitch } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { useSaveSettings } from './use-save-settings.ts';

type Theme = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'dresser.theme';
const THEMES: [Theme, string][] = [
  ['system', 'System'],
  ['light', 'Light'],
  ['dark', 'Dark'],
];

function readTheme(): Theme {
  const theme = document.documentElement.dataset.theme;
  return theme === 'light' || theme === 'dark' ? theme : 'system';
}

/** Kept on this device. web/public/theme.js applies it before the first paint. */
function applyTheme(theme: Theme) {
  try {
    if (theme === 'system') {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, theme);
    }
  } catch {
    /* private window: lasts until it is closed */
  }
  const { dresserTheme } = window as unknown as { dresserTheme?: (theme: string) => void };
  dresserTheme?.(theme);
}

function ThemeRow() {
  const [theme, setTheme] = useState(readTheme);
  const choose = (chosen: Theme) => {
    setTheme(chosen);
    applyTheme(chosen);
  };
  return (
    <SettingRow title="Theme">
      <SegmentedControl label="Theme" value={theme} onChange={choose} options={THEMES} />
    </SettingRow>
  );
}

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
