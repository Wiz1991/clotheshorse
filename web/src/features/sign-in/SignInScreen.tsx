// Signing in with Google, and pairing a tablet with a code.
import { useEffect, useRef, useState } from 'react';
import { Drawing } from '../../components/Drawing.tsx';
import { Logo } from '../../components/Logo.tsx';
import { Button } from '../../components/ui/button.tsx';
import { api } from '../../lib/api.ts';
import { CodePad } from '../wall/CodePad.tsx';
import { GoogleMark } from './GoogleMark.tsx';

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
  /** Google is set up on this server. */
  hasGoogle: boolean;
  /** The server knows whose it is. */
  hasOwner: boolean;
  onSignedIn: () => void;
}

export function SignInScreen({ hasGoogle, hasOwner, onSignedIn }: SignInScreenProps) {
  const scannedCode = useScannedCode();
  const [isTablet, setIsTablet] = useState(() => /^#(wall|tablet)/.test(location.hash));
  const [error, setError] = useState(readReason);
  const google = useGoogleSignIn(setError);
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
        {hasGoogle && hasOwner ? (
          <Button
            type="button"
            size="lg"
            className="h-12! gap-3"
            disabled={google.isBusy}
            onClick={google.signIn}
          >
            <GoogleMark />
            Continue with Google
          </Button>
        ) : (
          <MissingSetup hasOwner={hasOwner} />
        )}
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
      <p className="text-muted-foreground">
        For a sign-in link, on the server:
        <code className="mt-1 block [overflow-wrap:anywhere] text-foreground">
          docker compose exec dresser node server/sign-in.ts
        </code>
      </p>
    </div>
  );
}
