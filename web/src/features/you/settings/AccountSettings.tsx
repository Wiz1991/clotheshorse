import { type FormEvent, useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Field } from '../../../components/ui/field.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Input } from '../../../components/ui/input.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { api } from '../../../lib/api.ts';
import { useInstallButton } from '../../../lib/install.tsx';
import { sendOutbox } from '../../../lib/offline/outbox.ts';
import { disablePush } from '../../../lib/push.ts';
import { forget } from '../../../lib/pwa.tsx';
import { useApp } from '../../../lib/store.tsx';
import { leaving } from '../../../lib/who.ts';
import { PasswordField, PasswordRow, PersonPasswordSheet, useSend } from './PasswordSheets.tsx';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { SheetButtons, SheetNote, SheetProblem } from './SheetParts.tsx';
import { useFetched } from './use-fetched.ts';

// Who else has a wardrobe on this server. Only where people are made in the app: with Google the list is in the settings of the server.

interface Person {
  id: string;
  name: string;
  /** What they type to sign in. */
  signInName: string;
  isOwner: boolean;
}
type Way = 'password' | 'none';
type OpenSheet = { kind: 'add' } | { kind: 'password' | 'remove'; person: Person };

function PeopleSettings({ way }: { way: Way }) {
  const { s: state } = useApp();
  const [round, setRound] = useState(0);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const people = useFetched<Person[]>('/api/people', round);
  const close = () => {
    setSheet(null);
    setRound(count => count + 1);
  };
  return (
    <section className="grid gap-2">
      <h2 className="text-base font-medium">People</h2>
      <SettingRows>
        {people?.map(person => (
          <PersonRow
            key={person.id}
            person={person}
            isMe={person.id === state.who}
            way={way}
            onOpen={setSheet}
          />
        ))}
        <SettingRow title="Add person" note="With a wardrobe of their own">
          <SettingButton label="Add person" onClick={() => setSheet({ kind: 'add' })}>
            Add
          </SettingButton>
        </SettingRow>
      </SettingRows>
      {sheet?.kind === 'add' && <AddPersonSheet way={way} close={close} />}
      {sheet?.kind === 'password' && <PersonPasswordSheet person={sheet.person} close={close} />}
      {sheet?.kind === 'remove' && <RemovePersonSheet person={sheet.person} close={close} />}
    </section>
  );
}

interface PersonRowProps {
  person: Person;
  isMe: boolean;
  way: Way;
  onOpen: (sheet: OpenSheet) => void;
}

function PersonRow({ person, isMe, way, onOpen }: PersonRowProps) {
  const { name, signInName, isOwner } = person;
  const isOtherName = way === 'password' && signInName !== name;
  return (
    <SettingRow
      title={isMe ? `${name} (you)` : name}
      note={isOtherName && `Signs in as ${signInName}`}
    >
      {way === 'password' && !isMe && (
        <SettingButton
          label={`New password for ${name}`}
          onClick={() => onOpen({ kind: 'password', person })}
        >
          Password
        </SettingButton>
      )}
      {!isMe && !isOwner && (
        <SettingButton label={`Remove ${name}`} onClick={() => onOpen({ kind: 'remove', person })}>
          Remove
        </SettingButton>
      )}
    </SettingRow>
  );
}

function AddPersonSheet({ way, close }: { way: Way; close: () => void }) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const { error, isBusy, send } = useSend(close);
  const hasPassword = way === 'password';
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send('/api/people', { name, ...(hasPassword && { password }) }, 'Added');
  };
  return (
    <Sheet title="Add person" close={close}>
      <form className="grid gap-5" onSubmit={submit}>
        <Field label="Name">
          <Input
            className="h-11"
            value={name}
            onChange={event => setName(event.target.value)}
            autoComplete="off"
            maxLength={60}
            required
          />
        </Field>
        {hasPassword && (
          <>
            <PasswordField label="Password" value={password} onChange={setPassword} isNew />
            <SheetNote>They can change it in You, Account.</SheetNote>
          </>
        )}
        <SheetProblem text={error} />
        <SheetButtons>
          <Button type="submit" disabled={isBusy}>
            Add
          </Button>
        </SheetButtons>
      </form>
    </Sheet>
  );
}

function RemovePersonSheet({ person, close }: { person: Person; close: () => void }) {
  const { say } = useApp();
  const [error, setError] = useState('');
  const remove = async () => {
    try {
      await api('DELETE', `/api/people/${person.id}`);
      say('Removed');
      close();
    } catch (problem) {
      setError((problem as Error).message);
    }
  };
  return (
    <Sheet title={`Remove ${person.name}?`} close={close}>
      <p className="text-sm">
        They can no longer open Komoda. Their wardrobe stays on the server, and is there again when
        you add {person.signInName} once more.
      </p>
      <SheetProblem text={error} />
      <SheetButtons>
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button variant="destructive" onClick={remove}>
          Remove
        </Button>
      </SheetButtons>
    </Sheet>
  );
}

export function AccountSettings({ version }: { version?: string }) {
  const { s: state, say } = useApp();
  const signOut = async () => {
    const stay = leaving();
    try {
      // without a connection to the alert service they can still leave
      await disablePush().catch(() => {});
      // what was done without a connection must not get lost with the rest
      await sendOutbox(() => {});
      await api('POST', '/api/logout');
      location.hash = '#today';
      // App reloads and clears this browser
      dispatchEvent(new Event('dresser:signed-out'));
    } catch (error) {
      stay();
      await forget();
      say((error as Error).message, { bad: true });
    }
  };
  const { way, name, email, admin } = state.me ?? {};
  const isOpen = way === 'none';
  const title = email || (isOpen ? state.settings.name : '') || name || 'Signed in';
  return (
    <div className="grid gap-8">
      <SettingRows>
        <SettingRow title={title} note={version && `Version ${version}`}>
          <SettingButton onClick={signOut}>
            <Icon name="out" />
            {isOpen ? 'Switch person' : 'Sign out'}
          </SettingButton>
        </SettingRow>
        {way === 'password' && <PasswordRow />}
        <InstallRow />
      </SettingRows>
      {way && (isOpen || admin) && <PeopleSettings way={way} />}
    </div>
  );
}

/** Only while Dresser is open in a browser that can install it. */
function InstallRow() {
  const { how, press, sheet } = useInstallButton();
  if (!how) {
    return null;
  }
  const needsHttps = how === 'https';
  return (
    <>
      <SettingRow title="Install app" note={needsHttps && 'Needs https on the server'}>
        {!needsHttps && (
          <SettingButton label="Install app" onClick={press}>
            Install
          </SettingButton>
        )}
      </SettingRow>
      {sheet}
    </>
  );
}
