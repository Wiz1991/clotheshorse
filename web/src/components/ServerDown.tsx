// The server did not answer. A tablet on the wall has nobody to press the button, so it also tries by itself.
import { useEffect } from 'react';
import { Drawing } from './Drawing.tsx';
import { Button } from './ui/button.tsx';
import { Icon } from './ui/Icon.tsx';

const SECONDS_BETWEEN_TRIES = 5;

export function ServerDown({ onRetry }: { onRetry: () => void }) {
  useEffect(() => {
    const timer = setInterval(onRetry, SECONDS_BETWEEN_TRIES * 1000);
    return () => clearInterval(timer);
  }, [onRetry]);
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-5 p-6 text-center">
      <Drawing name="broken" />
      <div className="grid gap-1.5">
        <h1 className="text-base font-medium">Komoda can't be reached</h1>
        <p className="text-[15px] text-muted-foreground">
          Trying again every {SECONDS_BETWEEN_TRIES} seconds
        </p>
      </div>
      <Button variant="outline" onClick={onRetry}>
        <Icon name="refresh" />
        Try again
      </Button>
    </main>
  );
}
