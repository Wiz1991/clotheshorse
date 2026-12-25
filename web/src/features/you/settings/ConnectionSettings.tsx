import type { ReactNode } from 'react';
import type { Integration } from '../../../../../shared/types.ts';
import { ConnectGoogle } from '../../../components/ConnectGoogle.tsx';
import { CalendarMark, GmailMark } from '../../../components/GoogleMarks.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { useApp } from '../../../lib/store.tsx';
import { date, time } from '../../../lib/words.ts';
import { describeFault } from './describe-fault.tsx';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { getHost } from './setting-text.ts';
import {
  type Connections,
  findIntegration,
  type SettingsSheetName,
  type Sharing,
} from './setting-types.ts';
import { useFetched } from './use-fetched.ts';
import { useSaveSettings } from './use-save-settings.ts';

export interface ConnectionSettingsProps {
  /** Null until they are read. */
  connections: Connections | null;
  onOpen: (sheet: SettingsSheetName) => void;
}

export function ConnectionSettings({ connections, onOpen }: ConnectionSettingsProps) {
  const { s: state } = useApp();
  const mail = findIntegration(state.integrations, 'mail');
  const google = connections?.google;
  return (
    <SettingRows>
      <GmailRow google={google} mail={mail} onOpen={onOpen} />
      {connections?.mail.set && (
        <MailboxRow user={connections.mail.user} mail={google?.mail ? undefined : mail} />
      )}
      <GoogleCalendarRow
        google={google}
        calendar={findIntegration(state.integrations, 'calendar')}
      />
      <CalendarLinkRows calendars={state.settings.calendars} />
      <WeatherRow
        town={state.settings.place?.name}
        weather={findIntegration(state.integrations, 'weather')}
        onOpen={onOpen}
      />
      <ShareRow onOpen={onOpen} />
    </SettingRows>
  );
}

type Google = Connections['google'];

interface GoogleControlProps {
  part: 'mail' | 'calendar';
  google?: Google;
  integration?: Integration;
  /** Stands there while it is connected and works. */
  children: ReactNode;
}

function GoogleControl({ part, google, integration, children }: GoogleControlProps) {
  if (!google?.[part]) {
    return <ConnectGoogle part={part} isReady={!!google?.ready} />;
  }
  return integration?.state === 'error' ? <ConnectGoogle part={part} isAgain /> : children;
}

/** What stands under a service that is not connected. */
const describeOffer = (google: Google | undefined, offer: string) =>
  google && !google.ready ? 'Not set up on this server' : offer;

interface GmailRowProps {
  google?: Google;
  mail?: Integration;
  onOpen: (sheet: SettingsSheetName) => void;
}

function GmailRow({ google, mail, onOpen }: GmailRowProps) {
  const note = google?.mail
    ? (describeFault(mail) ?? google.user ?? 'Connected')
    : describeOffer(google, 'Finds clothes you bought online');
  return (
    <SettingRow icon={<GmailMark />} title="Gmail" note={note}>
      <GoogleControl part="mail" google={google} integration={mail}>
        <SettingButton label="Gmail options" onClick={() => onOpen('mail')}>
          Options
        </SettingButton>
      </GoogleControl>
    </SettingRow>
  );
}

/** A mailbox that is read with a password instead of through Google. */
function MailboxRow({ user, mail }: { user?: string; mail?: Integration }) {
  const { act } = useApp();
  return (
    <SettingRow
      icon={<Icon name="mail" />}
      title={user ?? 'Mailbox'}
      note={describeFault(mail) ?? 'Connected'}
    >
      <SettingButton
        label="Remove mailbox"
        onClick={() => act('DELETE', '/api/mail', undefined, 'Mailbox removed')}
      >
        Remove
      </SettingButton>
    </SettingRow>
  );
}

function GoogleCalendarRow({ google, calendar }: { google?: Google; calendar?: Integration }) {
  const { act } = useApp();
  const note = google?.calendar
    ? (describeFault(calendar) ?? 'Connected')
    : describeOffer(google, 'Outfits for your plans');
  return (
    <SettingRow icon={<CalendarMark />} title="Google Calendar" note={note}>
      <GoogleControl part="calendar" google={google} integration={calendar}>
        <SettingButton
          label="Disconnect Google Calendar"
          onClick={() => act('DELETE', '/api/google/calendar', undefined, 'Calendar disconnected')}
        >
          Disconnect
        </SettingButton>
      </GoogleControl>
    </SettingRow>
  );
}

function CalendarLinkRows({ calendars }: { calendars: string[] }) {
  const save = useSaveSettings();
  const remove = (index: number) =>
    save({ calendars: calendars.filter((_, other) => other !== index) }, 'Calendar removed');
  return calendars.map((address, index) => (
    <SettingRow
      key={address}
      icon={<Icon name="plan" />}
      title={getHost(address)}
      note="Calendar link"
    >
      <SettingButton label={`Remove calendar ${index + 1}`} onClick={() => remove(index)}>
        Remove
      </SettingButton>
    </SettingRow>
  ));
}

interface WeatherRowProps {
  town?: string;
  weather?: Integration;
  onOpen: (sheet: SettingsSheetName) => void;
}

function WeatherRow({ town, weather, onOpen }: WeatherRowProps) {
  const hasTown = town !== undefined;
  return (
    <SettingRow
      icon={<Icon name="sun" />}
      title="Weather"
      note={describeFault(weather) ?? town ?? 'Choose your town'}
    >
      <SettingButton
        label={hasTown ? 'Change town' : 'Choose town'}
        variant={hasTown ? 'outline' : 'default'}
        onClick={() => onOpen('weather')}
      >
        {hasTown ? 'Change' : 'Choose'}
      </SettingButton>
    </SettingRow>
  );
}

/** Android has Komoda in its share menu by itself. An iPhone needs a Shortcut for that. */
function ShareRow({ onOpen }: { onOpen: (sheet: SettingsSheetName) => void }) {
  const { s: state } = useApp();
  const sharing = useFetched<Sharing>('/api/share-key', state.rev);
  if (!sharing?.hasShortcut && !sharing?.key) {
    return null;
  }
  const { key } = sharing;
  const use = key?.used ? `Last used ${date(key.used)} ${time(key.used)}` : 'Not used yet';
  return (
    <SettingRow
      icon={<Icon name="share" />}
      title="iPhone share menu"
      note={key ? use : 'Adds links and photos from other apps'}
    >
      <SettingButton
        label={key ? 'Share menu options' : 'Set up share menu'}
        variant={key ? 'outline' : 'default'}
        onClick={() => onOpen('share')}
      >
        {key ? 'Options' : 'Set up'}
      </SettingButton>
    </SettingRow>
  );
}
