import { type FormEvent, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { api } from '../../lib/api.ts';

export interface PasswordFormProps {
  /** Nobody has used this server yet: the first person chooses a name and a password. */
  isNew: boolean;
  setError: (message: string) => void;
  onSignedIn: () => void;
}

export function PasswordForm({ isNew, setError, onSignedIn }: PasswordFormProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    setError('');
    try {
      await api('POST', isNew ? '/api/setup' : '/api/sign-in', { name, password });
      onSignedIn();
    } catch (problem) {
      setError((problem as Error).message);
      setIsBusy(false);
    }
  };
  return (
    <form className="grid gap-4" onSubmit={submit}>
      {isNew && <h2 className="text-base font-medium">Create your account</h2>}
      <Field label="Name">
        <Input
          className="h-11"
          value={name}
          onChange={event => setName(event.target.value)}
          autoComplete="username"
          autoCapitalize={isNew ? 'words' : 'none'}
          spellCheck={false}
          maxLength={200}
          required
        />
      </Field>
      <Field label="Password" hint={isNew && 'At least 8 characters'}>
        <Input
          className="h-11"
          type="password"
          value={password}
          onChange={event => setPassword(event.target.value)}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          minLength={isNew ? 8 : undefined}
          required
        />
      </Field>
      <Button size="lg" className="h-12!" disabled={isBusy}>
        {isNew ? 'Create account' : 'Sign in'}
      </Button>
    </form>
  );
}
