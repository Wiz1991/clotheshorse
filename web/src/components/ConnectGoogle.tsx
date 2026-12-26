import { type ComponentProps, useState } from 'react';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/store.tsx';
import { Button } from './ui/button.tsx';

interface ConnectGoogleProps extends ComponentProps<typeof Button> {
  part: 'mail' | 'calendar';
  /** It was connected before. */
  isAgain?: boolean;
  /** Google is set up on this server. */
  isReady?: boolean;
}

/** The one press that connects a service. Google asks for the permission on its own page and sends the person back to Settings. */
export function ConnectGoogle({
  part,
  isAgain,
  isReady = true,
  children,
  ...rest
}: ConnectGoogleProps) {
  const { say } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const service = part === 'mail' ? 'Gmail' : 'Google Calendar';
  const connect = async () => {
    setIsBusy(true);
    try {
      const answer = await api<{ data: { url: string } }>('POST', `/api/google/${part}`);
      location.href = answer.data.url;
    } catch (error) {
      say((error as Error).message, { bad: true });
      setIsBusy(false);
    }
  };
  return (
    <Button
      size="sm"
      variant={isReady ? 'default' : 'outline'}
      aria-label={isAgain ? `Connect ${service} again` : `Connect ${service}`}
      disabled={isBusy || !isReady}
      onClick={connect}
      {...rest}
    >
      {children ?? (isAgain ? 'Connect again' : 'Connect')}
    </Button>
  );
}
