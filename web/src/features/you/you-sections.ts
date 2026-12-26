// The pages under You, and what stands beside their names in the list.
import type { State } from '../../../../shared/types.ts';
import { findLatestPhoto, PHOTO_KINDS } from '../body/body-photos.ts';
import {
  SETTINGS_SECTIONS,
  type SettingsSectionName,
  type SettingsSheetName,
} from './settings/setting-types.ts';

export const ABOUT_SECTIONS = ['size', 'style', 'photos'] as const;
export type AboutSectionName = (typeof ABOUT_SECTIONS)[number];
export type SectionName = AboutSectionName | 'settings';

export const SECTION_TITLES: Record<SectionName, string> = {
  size: 'Size',
  style: 'Style',
  photos: 'Photos',
  settings: 'Settings',
};

interface SectionAddress {
  /** Undefined for #you itself. */
  section?: SectionName;
  /** The part of the settings to show first. */
  group?: SettingsSectionName;
  sheet?: SettingsSheetName;
}

/** Addresses that open one thing in the settings. Alerts, bookmarks and version 0.1 use them. */
const SHEETS: Record<string, [SettingsSectionName, SettingsSheetName]> = {
  weather: ['connections', 'weather'],
  place: ['connections', 'weather'],
  mail: ['connections', 'mail'],
  share: ['connections', 'share'],
  here: ['tablet', 'here'],
  restore: ['data', 'restore'],
};

const isAbout = (id: string): id is AboutSectionName =>
  ABOUT_SECTIONS.includes(id as AboutSectionName);
const isSettingsGroup = (id: string): id is SettingsSectionName =>
  SETTINGS_SECTIONS.includes(id as SettingsSectionName);

/** What #you-<id> opens. */
export function findSection(id: string): SectionAddress {
  if (isAbout(id)) {
    return { section: id };
  }
  if (Object.hasOwn(SHEETS, id)) {
    const [group, sheet] = SHEETS[id];
    return { section: 'settings', group, sheet };
  }
  if (isSettingsGroup(id)) {
    return { section: 'settings', group: id };
  }
  return id === 'settings' ? { section: 'settings' } : {};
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

/** What is filled in already, so that nobody has to open a page to look. */
export function summariseSection(section: AboutSectionName, state: State): string {
  switch (section) {
    case 'size':
      return summariseSizes(state);
    case 'style':
      return summariseStyle(state);
    case 'photos':
      return summarisePhotos(state);
  }
}
