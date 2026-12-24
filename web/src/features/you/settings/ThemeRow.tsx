import { useState } from 'react';
import { SegmentedControl } from '../../../components/ui/SegmentedControl.tsx';
import { SettingRow } from './SettingRow.tsx';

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

export function ThemeRow() {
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
