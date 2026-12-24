import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { api } from '../../lib/api.ts';
import { useApp } from '../../lib/store.tsx';
import { askAgain } from '../today/suggestion-session.ts';

const ROW_SIZE = 'px-5 text-lg sm:h-22 sm:px-6 sm:text-2xl pointer-fine:h-16 sm:pointer-fine:h-22';
const PERSON_ROW = `h-16 w-full justify-start ${ROW_SIZE}`;
/** As large as a person's row, for the button below them. */
export const ADD_ROW = `h-16 w-full justify-center ${ROW_SIZE}`;

/** Everybody this tablet hangs there for. The one whose wall it is has the filled row. */
export function WallPeople() {
  const { s: state, say, refresh } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const people = state.wall ?? [];
  // what the one before was looking at
  useEffect(() => {
    if (state.role === 'tablet') {
      askAgain({ occ: null, planId: null });
    }
  }, []);
  const showWallOf = async (person: string) => {
    setIsBusy(true);
    try {
      await api('POST', '/api/wall', { person });
      await refresh(); // it brings the other person, and App starts over with them
    } catch (error) {
      say((error as Error).message, { bad: true });
    }
    setIsBusy(false);
  };
  return (
    <div role="group" aria-label="People" className="grid gap-2">
      {people.map(({ id, name, on: isShown }) => (
        <Button
          key={id}
          type="button"
          variant={isShown ? 'default' : 'outline'}
          aria-pressed={isShown}
          disabled={isBusy}
          className={PERSON_ROW}
          onClick={() => {
            if (!isShown) {
              showWallOf(id);
            }
          }}
        >
          <span className="truncate">{name}</span>
        </Button>
      ))}
    </div>
  );
}
