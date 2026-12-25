// Passwords, on a server where people sign in with one: your own, and a new one for somebody who has forgotten theirs.

import { useState } from 'react';
import { Field } from '../../../components/ui/field.tsx';
import { Input } from '../../../components/ui/input.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { api } from '../../../lib/api.ts';
import { useApp } from '../../../lib/store.tsx';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow } from './SettingRow.tsx';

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
  const { say } = useApp();
  const save = async () => {
    await api('POST', '/api/password', { current, password });
    say('Password changed');
    return true;
  };
  return (
    <Sheet title="Change password" close={close} onDo={save}>
      <PasswordField label="Current password" value={current} onChange={setCurrent} />
      <PasswordField label="New password" value={password} onChange={setPassword} isNew />
    </Sheet>
  );
}

interface PersonPasswordSheetProps {
  person: { id: string; name: string };
  close: () => void;
}

export function PersonPasswordSheet({ person, close }: PersonPasswordSheetProps) {
  const [password, setPassword] = useState('');
  const { say } = useApp();
  const save = async () => {
    await api('POST', `/api/people/${person.id}/password`, { password });
    say('Password changed');
    return true;
  };
  return (
    <Sheet title={`New password for ${person.name}`} close={close} onDo={save}>
      <PasswordField label="New password" value={password} onChange={setPassword} isNew />
    </Sheet>
  );
}
