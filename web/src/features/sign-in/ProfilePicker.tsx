import { useEffect, useState } from 'react';
import type { Profile } from '../../app/use-session.ts';
import { Button } from '../../components/ui/button.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { api } from '../../lib/api.ts';

export interface ProfilePickerProps {
  profiles: Profile[];
  setError: (message: string) => void;
  onSignedIn: () => void;
}

/** A name to tap. Somebody who is alone here has nothing to choose and goes straight in. */
export function ProfilePicker({ profiles, setError, onSignedIn }: ProfilePickerProps) {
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
