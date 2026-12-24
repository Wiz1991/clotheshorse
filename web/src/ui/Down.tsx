// The server did not answer. A tablet on the wall has nobody to press the button, so it also tries by itself.
import { useEffect } from 'react';
import { Logo } from './Logo.tsx';
import { Icon } from './kit.tsx';
import { Button } from './shadcn/button.tsx';

const EVERY = 5;
export function Down({ retry }: { retry: () => void }) {
  useEffect(() => { const timer = setInterval(retry, EVERY * 1000); return () => clearInterval(timer); }, [retry]);
  return <main className="grid min-h-dvh place-content-center justify-items-center gap-5 p-6 text-center">
    <Logo size={32} />
    <div className="grid gap-1.5"><h1 className="text-base font-medium">Dresser can't be reached</h1><p className="text-[15px] text-muted-foreground">Trying again every {EVERY} seconds</p></div>
    <Button variant="outline" onClick={retry}><Icon k="refresh" />Try again</Button>
  </main>;
}
