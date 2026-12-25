// Signing in, in the way this server is set up for, and pairing a tablet with a code.
import { useEffect, useRef, useState } from 'react';
import type { Session } from '../../app/use-session.ts';
import { Drawing } from '../../components/Drawing.tsx';
import { Logo } from '../../components/Logo.tsx';
import { Button } from '../../components/ui/button.tsx';
import { api } from '../../lib/api.ts';
import { CodePad } from '../wall/CodePad.tsx';
import { GoogleMark } from './GoogleMark.tsx';
import { PasswordForm } from './PasswordForm.tsx';
import { ProfilePicker } from './ProfilePicker.tsx';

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

export interface SignInScreenProps {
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
