// The settings under You, all on one page. Only what belongs to the person or this device: connections, alerts, tablets, backup. The washing machine is in Laundry, and everything about the server in its .env.
// Every choice is saved as it is made. #you-alerts scrolls to that part, #you-weather opens that sheet straight away.
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type State, type Tablet } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { api } from '../../../lib/api.ts';
import { copyText } from '../../../lib/copy-text.ts';
import { disablePush } from '../../../lib/push.ts';
import { isIos } from '../../../lib/pwa.tsx';
import { useApp } from '../../../lib/store.tsx';
import { leaving } from '../../../lib/who.ts';
import { date, time } from '../../../lib/words.ts';
import { AccountSettings } from './AccountSettings.tsx';
import { AlertSettings } from './AlertSettings.tsx';
import { ConnectionSettings } from './ConnectionSettings.tsx';
import { ConnectTabletSheet } from './ConnectTabletSheet.tsx';
import { DataSettings } from './DataSettings.tsx';
import { GeneralSettings } from './GeneralSettings.tsx';
import { GmailSheet } from './GmailSheet.tsx';
import { RestoreSheet } from './RestoreSheet.tsx';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { SheetNote, SheetProblem } from './SheetParts.tsx';
import type {
  Connections,
  ServerInfo,
  SettingsSectionName,
  SettingsSheetName,
} from './setting-types.ts';
import { SETTINGS_SECTIONS, type Sharing } from './setting-types.ts';
import { TabletNameField } from './TabletNameField.tsx';
import { TownSheet } from './TownSheet.tsx';
import { useFetched } from './use-fetched.ts';

/** The address that the Shortcut sends to. Made straight away when there is none yet, so that one tap copies it: Safari only lets a page copy during the tap. */
function useShareAddress() {
  const [address, setAddress] = useState('');
  /** There is one already, on some phone. It can't be shown, and a new one would end it. */
  const [isInUse, setIsInUse] = useState(false);
  const [error, setError] = useState('');
  const make = async () => {
    setError('');
    try {
      const { data } = await api<{ data: { key: string } }>('POST', '/api/share-key');
      setAddress(`${location.origin}/api/share/${data.key}`);
      setIsInUse(false);
    } catch (problem) {
      setError((problem as Error).message);
    }
  };
  useEffect(() => {
    api<{ data: Sharing }>('GET', '/api/share-key').then(
      ({ data }) => (data.key ? setIsInUse(true) : make()),
      problem => setError(problem.message),
    );
  }, []);
  return { address, isInUse, error, make };
}

const SHORTCUT_FILE = '/api/shortcut/Komoda.shortcut';

/** Puts Komoda in the share menu of an iPhone, or takes it out again. */
function ShareSheet({ close }: { close: () => void }) {
  const { act } = useApp();
  const { address, isInUse, error, make } = useShareAddress();
  const turnOff = async () => {
    if (await act('DELETE', '/api/share-key', undefined, 'Sharing turned off')) {
      close();
    }
  };
  return (
    <Sheet title="iPhone share menu" close={close}>
      {isInUse && (
        <SettingRows>
          <SettingRow title="New address" note="The one in use stops working">
            <SettingButton label="Make a new address" onClick={make}>
              Make
            </SettingButton>
          </SettingRow>
          <SettingRow title="Sharing" note="The Shortcut stops working">
            <SettingButton label="Turn off sharing" onClick={turnOff}>
              Turn off
            </SettingButton>
          </SettingRow>
        </SettingRows>
      )}
      {address && <SetupSteps address={address} />}
      <SheetProblem text={error} />
    </Sheet>
  );
}

function SetupSteps({ address }: { address: string }) {
  const { say } = useApp();
  const copy = async () => {
    const isCopied = await copyText(address);
    say(isCopied ? 'Copied' : 'Could not copy', { bad: !isCopied });
  };
  return (
    <>
      {!isIos() && <SheetNote>Open this page on your iPhone.</SheetNote>}
      <ol className="divide-y border-y">
        <Step title="1. Copy the address" note="Like a password, and it can only add">
          <Button size="sm" onClick={copy}>
            Copy
          </Button>
        </Step>
        <Step title="2. Add the Shortcut" note="Paste the address when it asks">
          <Button
            variant="outline"
            size="sm"
            href={SHORTCUT_FILE}
            target="_blank"
            rel="noreferrer"
            aria-label="Get the Shortcut"
          >
            Get
          </Button>
        </Step>
        <Step title="3. Share from any app" note="Share, then Komoda" />
      </ol>
    </>
  );
}

const Step = (props: { title: string; note: string; children?: ReactNode }) => (
  <li>
    <SettingRow {...props} />
  </li>
);

/** A tablet that asked something this recently is still on. */
const ONLINE_WITHIN = 15 * 60_000;

function describeLastSeen({ seen }: Tablet, now: State['now']) {
  if (!seen) {
    return 'Never used';
  }
  return now - seen < ONLINE_WITHIN ? 'Online' : `Last seen ${date(seen)} ${time(seen)}`;
}

function TabletSettings({ onOpen }: { onOpen: (sheet: SettingsSheetName) => void }) {
  const { s: state, act } = useApp();
  return (
    <SettingRows>
      <SettingRow title="Tablet view" note="Today and laundry in large">
        <Button variant="outline" size="sm" href="#wall" aria-label="Preview the tablet view">
          Preview
        </Button>
      </SettingRow>
      <SettingRow title="This device" note="Turns it into the tablet">
        <SettingButton label="Use this device as the tablet" onClick={() => onOpen('here')}>
          Use
        </SettingButton>
      </SettingRow>
      <SettingRow title="Another device" note="Scan a code with it">
        <SettingButton label="Connect another device" onClick={() => onOpen('tablet')}>
          Connect
        </SettingButton>
      </SettingRow>
      {state.tablets.map(tablet => (
        <SettingRow key={tablet.id} title={tablet.name} note={describeLastSeen(tablet, state.now)}>
          <SettingButton
            label={`Remove ${tablet.name}`}
            onClick={() => act('DELETE', `/api/tablets/${tablet.id}`, undefined, 'Tablet removed')}
          >
            Remove
          </SettingButton>
        </SettingRow>
      ))}
    </SettingRows>
  );
}

/** This browser stops being somebody's own and only shows the tablet view. The way back is signing in again. */
function UseAsTabletSheet({ close }: { close: () => void }) {
  const [name, setName] = useState('');
  const turnIntoTablet = async () => {
    const stay = leaving();
    try {
      await disablePush().catch(() => {});
      const { code } = await api<{ code: string }>('POST', '/api/tablets/code');
      await api('POST', '/api/tablets/pair', { code, name: name.trim() || 'Tablet' });
      await api('POST', '/api/logout');
      location.hash = '#wall';
      dispatchEvent(new Event('dresser:signed-out'));
    } catch (error) {
      stay();
      throw error;
    }
  };
  return (
    <Sheet title="Use as tablet" close={close} onDo={turnIntoTablet} action="Use as tablet">
      <p className="text-sm">
        This device will only show today's outfit and the laundry. To leave, tap the clock.
      </p>
      <TabletNameField value={name} onChange={setName} placeholder="Bathroom" />
    </Sheet>
  );
}

const GROUP_TITLES: Record<SettingsSectionName, string> = {
  general: 'General',
  connections: 'Connections',
  alerts: 'Alerts',
  tablet: 'Tablet',
  data: 'Data',
  account: 'Account',
};

interface SettingsSectionProps {
  /** The part to scroll to. */
  group?: SettingsSectionName;
  /** Open straight away. */
  sheet?: SettingsSheetName;
}

export function SettingsSection({ group, sheet }: SettingsSectionProps) {
  const { s: state } = useApp();
  const [openSheet, setOpenSheet] = useState<SettingsSheetName | null>(sheet ?? null);
  const connections = useFetched<Connections>('/api/secrets', state.rev);
  const server = useFetched<ServerInfo>('/api/system', state.rev);
  const asked = useRef<HTMLElement>(null);
  // what is fetched can still make room above it
  useEffect(() => {
    asked.current?.scrollIntoView({ block: 'start' });
  }, [!!connections, !!server]);
  return (
    <div className="grid gap-8 lg:gap-10">
      {SETTINGS_SECTIONS.map(name => (
        <section
          key={name}
          ref={name === group && name !== SETTINGS_SECTIONS[0] ? asked : undefined}
          aria-label={GROUP_TITLES[name]}
          className="scroll-mt-20 lg:grid lg:grid-cols-[160px_minmax(0,1fr)] lg:gap-x-6"
        >
          <h2 className="flex min-h-11 items-center self-start text-base font-medium">
            {GROUP_TITLES[name]}
          </h2>
          <div className="min-w-0">
            <SectionRows
              name={name}
              connections={connections}
              server={server}
              onOpen={setOpenSheet}
            />
          </div>
        </section>
      ))}
      <OpenSheet
        name={openSheet}
        hasGmail={!!connections?.google.mail}
        server={server}
        close={() => setOpenSheet(null)}
      />
    </div>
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
