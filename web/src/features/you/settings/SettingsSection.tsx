// The settings under You, a page for each section. Only what belongs to the person or this device: connections, alerts, tablets, backup. The washing machine is in Laundry, and everything about the server in its .env.
// Every choice is saved as it is made. #you-weather opens that sheet straight away.
import { useState } from 'react';
import { useApp } from '../../../lib/store.tsx';
import { AccountSettings } from './AccountSettings.tsx';
import { AlertSettings } from './AlertSettings.tsx';
import { ConnectionSettings } from './ConnectionSettings.tsx';
import { ConnectTabletSheet } from './ConnectTabletSheet.tsx';
import { DataSettings } from './DataSettings.tsx';
import { GeneralSettings } from './GeneralSettings.tsx';
import { GmailSheet } from './GmailSheet.tsx';
import { RestoreSheet } from './RestoreSheet.tsx';
import { ShareSheet } from './ShareSheet.tsx';
import type {
  Connections,
  ServerInfo,
  SettingsSectionName,
  SettingsSheetName,
} from './setting-types.ts';
import { TabletSettings } from './TabletSettings.tsx';
import { TownSheet } from './TownSheet.tsx';
import { UseAsTabletSheet } from './UseAsTabletSheet.tsx';
import { useFetched } from './use-fetched.ts';

export interface SettingsSectionProps {
  name: SettingsSectionName;
  /** Open straight away. */
  sheet?: SettingsSheetName;
}

export function SettingsSection({ name, sheet }: SettingsSectionProps) {
  const { s: state } = useApp();
  const [openSheet, setOpenSheet] = useState<SettingsSheetName | null>(sheet ?? null);
  const connections = useFetched<Connections>('/api/secrets', state.rev);
  const server = useFetched<ServerInfo>('/api/system', state.rev);
  return (
    <>
      <SectionRows name={name} connections={connections} server={server} onOpen={setOpenSheet} />
      <OpenSheet
        name={openSheet}
        hasGmail={!!connections?.google.mail}
        server={server}
        close={() => setOpenSheet(null)}
      />
    </>
  );
}

interface SectionRowsProps {
  name: SettingsSectionName;
  connections: Connections | null;
  server: ServerInfo | null;
  onOpen: (sheet: SettingsSheetName) => void;
}

function SectionRows({ name, connections, server, onOpen }: SectionRowsProps) {
  switch (name) {
    case 'general':
      return <GeneralSettings />;
    case 'connections':
      return <ConnectionSettings connections={connections} onOpen={onOpen} />;
    case 'alerts':
      return <AlertSettings url={server?.url ?? null} />;
    case 'tablet':
      return <TabletSettings onOpen={onOpen} />;
    case 'data':
      return <DataSettings pictures={server?.pictures} onOpen={onOpen} />;
    case 'account':
      return <AccountSettings version={server?.version} />;
  }
}

interface OpenSheetProps {
  name: SettingsSheetName | null;
  hasGmail: boolean;
  server: ServerInfo | null;
  close: () => void;
}

function OpenSheet({ name, hasGmail, server, close }: OpenSheetProps) {
  switch (name) {
    case 'weather':
      return <TownSheet close={close} />;
    case 'mail':
      return hasGmail && <GmailSheet close={close} />;
    case 'share':
      return <ShareSheet close={close} />;
    case 'here':
      return <UseAsTabletSheet close={close} />;
    case 'tablet':
      return <ConnectTabletSheet url={server?.url ?? null} close={close} />;
    case 'restore':
      return <RestoreSheet pictureCount={server?.pictures.n ?? 0} close={close} />;
    default:
      return null;
  }
}
