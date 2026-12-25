// The pages under You, and what stands beside their names in the list.
import type { State } from '../../../../shared/types.ts';
import { n } from '../../lib/words.ts';
import { findLatestPhoto, PHOTO_KINDS } from '../body/body-photos.ts';
import {
  findIntegration,
  SETTINGS_SECTIONS,
  type SettingsSectionName,
  type SettingsSheetName,
} from './settings/setting-types.ts';

const ABOUT_SECTIONS = ['size', 'style', 'photos'] as const;
export type SectionName = (typeof ABOUT_SECTIONS)[number] | SettingsSectionName;

export const SECTION_TITLES: Record<SectionName, string> = {
  size: 'Size',
  style: 'Style',
  photos: 'Photos',
  general: 'General',
  connections: 'Connections',
  alerts: 'Alerts',
  tablet: 'Tablet',
  data: 'Data',
  account: 'Account',
};

export const SECTION_GROUPS: { title: string; sections: readonly SectionName[] }[] = [
  { title: 'About you', sections: ABOUT_SECTIONS },
  { title: 'Settings', sections: SETTINGS_SECTIONS },
];

interface SectionAddress {
  /** Undefined for #you itself. */
  section?: SectionName;
  sheet?: SettingsSheetName;
}

/** Addresses that open one thing in a section. Alerts, bookmarks and version 0.1 use them. */
const SHORTCUTS: Record<string, SectionAddress> = {
  settings: { section: 'general' },
  weather: { section: 'connections', sheet: 'weather' },
  place: { section: 'connections', sheet: 'weather' },
  mail: { section: 'connections', sheet: 'mail' },
  share: { section: 'connections', sheet: 'share' },
  here: { section: 'tablet', sheet: 'here' },
  restore: { section: 'data', sheet: 'restore' },
};

const isSectionName = (id: string): id is SectionName =>
  [...ABOUT_SECTIONS, ...SETTINGS_SECTIONS].includes(id as SectionName);

/** What #you-<id> opens. */
export function findSection(id: string): SectionAddress {
  if (isSectionName(id)) {
    return { section: id };
  }
  return Object.hasOwn(SHORTCUTS, id) ? SHORTCUTS[id] : {};
}

function summariseSizes({ settings: { sizes } }: State) {
  const known = ['top', 'bottom', 'shoes'].map(kind => sizes[kind]).filter(Boolean);
  return [...new Set(known)].join(', ');
}

function summariseStyle({ settings: { look } }: State) {
  if (look.skin) {
    return look.build ? 'Colours and build' : 'Colours';
  }
  return look.build ? 'Build' : '';
}

function summarisePhotos({ bodyPhotos }: State) {
  const taken = PHOTO_KINDS.filter(kind => findLatestPhoto(bodyPhotos, kind));
  return `${taken.length} of ${PHOTO_KINDS.length}`;
}

function summariseConnections({ settings: { place, calendars }, integrations }: State) {
  const hasCalendar = calendars.length > 0 || findIntegration(integrations, 'calendar');
  return [
    place && 'Weather',
    findIntegration(integrations, 'mail') && 'Gmail',
    hasCalendar && 'Calendar',
  ]
    .filter(Boolean)
    .join(', ');
}

/** What is filled in already, so that nobody has to open a page to look. */
export function summariseSection(section: SectionName, state: State): string {
  switch (section) {
    case 'size':
      return summariseSizes(state);
    case 'style':
      return summariseStyle(state);
    case 'photos':
      return summarisePhotos(state);
    case 'connections':
      return summariseConnections(state);
    case 'alerts':
      return state.settings.ntfy ? 'ntfy' : '';
    case 'tablet':
      return state.tablets.length ? n(state.tablets.length, 'tablet') : '';
    default:
      return '';
  }
}
