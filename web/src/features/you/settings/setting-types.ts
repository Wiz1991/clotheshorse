import type { Integration, Settings } from '../../../../../shared/types.ts';

/** Which accounts and addresses are connected. Never the passwords themselves. */
export interface Connections {
  mail: { set: boolean; user?: string };
  google: {
    /** Set up on this server. */
    ready: boolean;
    mail: boolean;
    calendar: boolean;
    user?: string;
  };
  calendar: { set: boolean; hosts: string[] };
  ntfy: { set: boolean; host?: string };
}

/** The key that the Shortcut on an iPhone adds things with. It can't be read again, only replaced. */
interface ShareKey {
  created: number;
  used: number | null;
}
export interface Sharing {
  /** The Shortcut lies on this server. Without it there is nothing to set up. */
  hasShortcut: boolean;
  key: ShareKey | null;
}

export interface ServerInfo {
  version: string;
  url: string | null;
  pictures: { n: number; bytes: number };
}

export const SETTINGS_SECTIONS = [
  'general',
  'connections',
  'alerts',
  'tablet',
  'data',
  'account',
] as const;
export type SettingsSectionName = (typeof SETTINGS_SECTIONS)[number];

/** What opens over the settings. */
export type SettingsSheetName = 'mail' | 'weather' | 'here' | 'tablet' | 'restore' | 'share';

/** Null takes a setting away. */
export type SettingsPatch = { [Name in keyof Settings]?: Settings[Name] | null };

export const findIntegration = (integrations: Integration[], id: Integration['id']) =>
  integrations.find(integration => integration.id === id);
