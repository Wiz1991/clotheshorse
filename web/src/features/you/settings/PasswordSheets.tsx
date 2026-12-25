// Passwords, on a server where people sign in with one: your own, and a new one for somebody who has forgotten theirs.

import { type FormEvent, useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Field } from '../../../components/ui/field.tsx';
import { Input } from '../../../components/ui/input.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { api } from '../../../lib/api.ts';
import { useApp } from '../../../lib/store.tsx';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow } from './SettingRow.tsx';
import { SheetButtons, SheetProblem } from './SheetParts.tsx';

/** Sends a form and says in it what went wrong. */
export function useSend(onDone: () => void) {
  const { say } = useApp();
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const send = async (address: string, body: unknown, done: string) => {
    setIsBusy(true);
    setError('');
    try {
      await api('POST', address, body);
      say(done);
      onDone();
    } catch (problem) {
      setError((problem as Error).message);
      setIsBusy(false);
    }
  };
  return { error, isBusy, send };
}

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Chosen now, and not one that is there already. */
  isNew?: boolean;
}

export const PasswordField = ({ label, value, onChange, isNew }: PasswordFieldProps) => (
  <Field label={label} hint={isNew && 'At least 8 characters'}>
    <Input
      className="h-11"
      type="password"
      value={value}
      onChange={event => onChange(event.target.value)}
      autoComplete={isNew ? 'new-password' : 'current-password'}
      minLength={isNew ? 8 : undefined}
      required
    />
  </Field>
);

export function PasswordRow() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <SettingRow title="Password">
        <SettingButton label="Change password" onClick={() => setIsOpen(true)}>
          Change
        </SettingButton>
      </SettingRow>
      {isOpen && <OwnPasswordSheet close={() => setIsOpen(false)} />}
    </>
  );
}

function OwnPasswordSheet({ close }: { close: () => void }) {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const { error, isBusy, send } = useSend(close);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send('/api/password', { current, password }, 'Password changed');
  };
  return (
    <Sheet title="Change password" close={close}>
      <form className="grid gap-5" onSubmit={submit}>
        <PasswordField label="Current password" value={current} onChange={setCurrent} />
        <PasswordField label="New password" value={password} onChange={setPassword} isNew />
        <SheetProblem text={error} />
        <SheetButtons>
          <Button type="submit" disabled={isBusy}>
            Save
          </Button>
        </SheetButtons>
      </form>
    </Sheet>
  );
}

interface PersonPasswordSheetProps {
  person: { id: string; name: string };
  close: () => void;
}

export function PersonPasswordSheet({ person, close }: PersonPasswordSheetProps) {
  const [password, setPassword] = useState('');
  const { error, isBusy, send } = useSend(close);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(`/api/people/${person.id}/password`, { password }, 'Password changed');
  };
  return (
    <Sheet title={`New password for ${person.name}`} close={close}>
      <form className="grid gap-5" onSubmit={submit}>
        <PasswordField label="New password" value={password} onChange={setPassword} isNew />
        <SheetProblem text={error} />
        <SheetButtons>
          <Button type="submit" disabled={isBusy}>
            Save
          </Button>
        </SheetButtons>
      </form>
    </Sheet>
  );
}
