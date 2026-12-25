// Signing in, in the way this server is set up for, and pairing a tablet with a code.
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { Session } from '../../app/use-session.ts';
import { type Profile } from '../../app/use-session.ts';
import { Drawing } from '../../components/Drawing.tsx';
import { Logo } from '../../components/Logo.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { api } from '../../lib/api.ts';
import { CodePad } from '../wall/CodePad.tsx';

interface PasswordFormProps {
  /** Nobody has used this server yet: the first person chooses a name and a password. */
  isNew: boolean;
  setError: (message: string) => void;
  onSignedIn: () => void;
}

function PasswordForm({ isNew, setError, onSignedIn }: PasswordFormProps) {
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

interface ProfilePickerProps {
  profiles: Profile[];
  setError: (message: string) => void;
  onSignedIn: () => void;
}

/** A name to tap. Somebody who is alone here has nothing to choose and goes straight in. */
function ProfilePicker({ profiles, setError, onSignedIn }: ProfilePickerProps) {
  const [isBusy, setIsBusy] = useState(false);
  const enter = async (id: string) => {
    setIsBusy(true);
    setError('');
    try {
      await api('POST', `/api/profiles/${id}`);
      onSignedIn();
    } catch (problem) {
      setError((problem as Error).message);
      setIsBusy(false);
    }
  };
  const onlyOne = profiles.length === 1 ? profiles[0].id : undefined;
  useEffect(() => {
    if (onlyOne) {
      enter(onlyOne);
    }
  }, [onlyOne]);
  if (onlyOne && isBusy) {
    return <Spinner />;
  }
  return (
    <div className="grid gap-2" role="group" aria-label="Who are you?">
      {profiles.map(({ id, name }) => (
        <Button
          key={id}
          type="button"
          variant="outline"
          size="lg"
          className="h-14! text-base"
          disabled={isBusy}
          onClick={() => enter(id)}
        >
          <span className="truncate">{name}</span>
        </Button>
      ))}
    </div>
  );
}

/** Google's mark in its own colours, as its rules for the sign-in button ask. */
const GoogleMark = () => (
  <svg viewBox="0 0 48 48" className="size-5!" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

/** Why Google sent somebody back without letting them in. */
const REASONS: Record<string, string> = {
  not_allowed: 'This address is not on the list',
  access_denied: '',
  INVALID_TOKEN: 'This link no longer works',
};

function readReason() {
  const code = new URLSearchParams(location.search).get('error');
  return code ? (REASONS[code] ?? 'Sign-in did not work. Try again') : '';
}

const readScannedCode = () => /^#tablet-(\d{6})$/.exec(location.hash)?.[1] ?? '';

/** The code of a scanned link. It works once, so it goes out of the address, and so does the answer of Google. */
function useScannedCode() {
  const code = useRef(readScannedCode()).current;
  useEffect(() => {
    if (location.search || code) {
      history.replaceState(null, '', location.pathname + (code ? '#wall' : location.hash));
    }
  }, []);
  return code;
}

/** Goes to Google and comes back to this page. */
function useGoogleSignIn(setError: (message: string) => void) {
  const [isBusy, setIsBusy] = useState(false);
  const signIn = async () => {
    setIsBusy(true);
    setError('');
    try {
      const answer = await api<{ url: string }>('POST', '/api/auth/sign-in/social', {
        provider: 'google',
        callbackURL: '/',
        errorCallbackURL: '/',
      });
      location.href = answer.url;
    } catch (problem) {
      setError((problem as Error).message);
      setIsBusy(false);
    }
  };
  return { isBusy, signIn };
}

interface SignInScreenProps {
  session: Session;
  onSignedIn: () => void;
}

export function SignInScreen({ session, onSignedIn }: SignInScreenProps) {
  const scannedCode = useScannedCode();
  const [isTablet, setIsTablet] = useState(() => /^#(wall|tablet)/.test(location.hash));
  const [error, setError] = useState(readReason);
  const pairTablet = async (code: string) => {
    try {
      await api('POST', '/api/tablets/pair', { code });
      onSignedIn();
    } catch (problem) {
      return (problem as Error).message;
    }
  };
  const switchButton = (
    <Button
      type="button"
      variant="ghost"
      className="justify-self-center text-[15px] font-normal text-muted-foreground"
      onClick={() => {
        setIsTablet(!isTablet);
        setError('');
      }}
    >
      {isTablet ? 'Back' : 'Use as tablet'}
    </Button>
  );
  if (isTablet) {
    return (
      <main className="grid min-h-dvh place-items-center px-4 py-8">
        <h1 className="sr-only">Komoda</h1>
        <CodePad start={scannedCode} onSubmit={pairTablet}>
          {switchButton}
        </CodePad>
      </main>
    );
  }
  return (
    <main className="mx-auto w-full max-w-[372px] px-4 pt-[8vh] pb-10">
      <Drawing name="full" className="mx-auto mb-8 w-64" />
      <h1 className="mb-7 flex items-center gap-3 text-xl font-medium">
        <Logo size={32} />
        Komoda
      </h1>
      <div className="grid gap-4">
        <WayIn session={session} setError={setError} onSignedIn={onSignedIn} />
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        {switchButton}
      </div>
    </main>
  );
}

interface WayInProps extends SignInScreenProps {
  setError: (message: string) => void;
}

function WayIn({ session, setError, onSignedIn }: WayInProps) {
  const { way, refused, profiles = [], isNew, hasPassword, google, owner } = session;
  if (refused) {
    return <p className="text-sm">{refused}</p>;
  }
  if (way === 'none') {
    return <ProfilePicker profiles={profiles} setError={setError} onSignedIn={onSignedIn} />;
  }
  if (way === 'password') {
    return (
      <>
        <PasswordForm isNew={!!isNew} setError={setError} onSignedIn={onSignedIn} />
        {!isNew && !hasPassword && (
          <OnTheServer text="For your first password" command="new-password" />
        )}
      </>
    );
  }
  return google && owner ? <GoogleButton setError={setError} /> : <MissingSetup hasOwner={owner} />;
}

function GoogleButton({ setError }: { setError: (message: string) => void }) {
  const { isBusy, signIn } = useGoogleSignIn(setError);
  return (
    <Button type="button" size="lg" className="h-12! gap-3" disabled={isBusy} onClick={signIn}>
      <GoogleMark />
      Continue with Google
    </Button>
  );
}

const OnTheServer = ({ text, command }: { text: string; command: string }) => (
  <p className="text-sm text-muted-foreground">
    {text}, on the server:
    <code className="mt-1 block [overflow-wrap:anywhere] text-foreground">
      docker compose exec dresser node server/{command}.ts
    </code>
  </p>
);

function MissingSetup({ hasOwner }: { hasOwner: boolean }) {
  if (!hasOwner) {
    return (
      <div className="grid gap-2 text-sm">
        <p>OWNER_EMAIL is not set</p>
      </div>
    );
  }
  return (
    <div className="grid gap-2 text-sm">
      <p>Google sign-in is not set up</p>
      <OnTheServer text="For a sign-in link" command="sign-in" />
    </div>
  );
}
