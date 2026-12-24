// Signing in with Google, and pairing a tablet with a code.
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.ts';
import { Logo } from '../ui/Logo.tsx';
import { CodePad } from '../ui/CodePad.tsx';
import { Button } from '../ui/shadcn/button.tsx';
/** Google's mark in its own colours, as its rules for this button ask. */
const G = () => <svg viewBox="0 0 48 48" className="size-5!" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>;
/** Why Google sent somebody back without letting them in. */
const WHY: Record<string, string> = { not_allowed: 'This address is not on the list', access_denied: '', INVALID_TOKEN: 'This link no longer works' };
export function Login({ google, owner, done }: { /** set up on this server */ google: boolean; owner: boolean; done: () => void }) {
  const given = useRef(/^#tablet-(\d{6})$/.exec(location.hash)?.[1] ?? ''), [tablet, setTablet] = useState(/^#(wall|tablet)/.test(location.hash)), [err, setErr] = useState(() => { const e = new URLSearchParams(location.search).get('error'); return e ? WHY[e] ?? 'Sign-in did not work. Try again' : ''; }), [busy, setBusy] = useState(false);
  useEffect(() => { if (location.search || given.current) history.replaceState(null, '', location.pathname + (given.current ? '#wall' : location.hash)); /* a code from a scanned link works once */ }, []);
  const go = async () => { setBusy(true); setErr(''); try { const r = await api<{ url: string }>('POST', '/api/auth/sign-in/social', { provider: 'google', callbackURL: '/', errorCallbackURL: '/' }); location.href = r.url; } catch (x) { setErr((x as Error).message); setBusy(false); } };
  const pair = async (code: string) => { try { await api('POST', '/api/tablets/pair', { code }); done(); } catch (problem) { return (problem as Error).message; } };
  const swap = <Button type="button" variant="ghost" className="justify-self-center text-[15px] font-normal text-muted-foreground" onClick={() => { setTablet(!tablet); setErr(''); }}>{tablet ? 'Back' : 'Use as tablet'}</Button>, said = err && <p className="text-sm text-destructive" role="alert">{err}</p>;
  if (tablet) return <main className="grid min-h-dvh place-items-center px-4 py-8"><h1 className="sr-only">Dresser</h1><CodePad start={given.current} send={pair}>{swap}</CodePad></main>;
  return <main className="mx-auto w-full max-w-[372px] px-4 pt-[18vh] pb-10">
    <h1 className="mb-7 flex items-center gap-3 text-xl font-medium"><Logo size={32} />Dresser</h1>
    <div className="grid gap-4">{google && owner ? <Button type="button" size="lg" className="h-12! gap-3" disabled={busy} onClick={go}><G />Continue with Google</Button>
      : <div className="grid gap-2 text-sm"><p>{owner ? 'Google sign-in is not set up' : 'OWNER_EMAIL is not set'}</p>{owner && <p className="text-muted-foreground">For a sign-in link, on the server:<code className="mt-1 block [overflow-wrap:anywhere] text-foreground">docker compose exec dresser node server/sign-in.ts</code></p>}</div>}{said}{swap}</div>
  </main>;
}
