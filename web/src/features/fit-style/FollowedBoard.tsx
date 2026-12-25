// The Pinterest board somebody follows. What they save there becomes part of their taste.
import { useState } from 'react';
import type { LookBoard } from '../../../../shared/types.ts';
import { PinPicture } from '../../components/PinPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { FIELD_HEIGHT } from '../../components/ui/field-classes.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useApp } from '../../lib/store.tsx';
import { able as canDo, n as count, date } from '../../lib/words.ts';
import { MENU_ROW } from '../planning/control-classes.ts';
import { TasteWords } from './TasteWords.tsx';

const PICTURES_SHOWN = 5;
const PROBLEMS = { gone: 'Not public any more', away: 'Could not be read' };

export function FollowedBoard() {
  const { board, settings } = useApp().s;
  if (!board) {
    return <FollowForm />;
  }
  const taste = settings.look.board;
  return (
    <div className="grid gap-3">
      <BoardLine board={board} />
      {board.looks.length > 0 && <NewestLooks board={board} />}
      {taste && (
        <div>
          <TasteWords {...taste} />
        </div>
      )}
    </div>
  );
}

function FollowForm() {
  const { act } = useApp();
  const [link, setLink] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const follow = async () => {
    setIsAsking(true);
    await act('POST', '/api/style/board', { link }, 'Following');
    setIsAsking(false);
  };
  return (
    <form
      noValidate
      className="flex items-end gap-2"
      onSubmit={event => {
        event.preventDefault();
        follow();
      }}
    >
      <div className="max-w-sm flex-1">
        <Field label="Pinterest board">
          <Input
            type="url"
            inputMode="url"
            autoComplete="off"
            className={FIELD_HEIGHT}
            value={link}
            placeholder="Link of a public board"
            maxLength={600}
            onChange={event => setLink(event.target.value)}
          />
        </Field>
      </div>
      <Button variant="outline" disabled={!link.trim() || isAsking}>
        Follow
      </Button>
    </form>
  );
}

function describeBoard({ looks, checked, problem }: LookBoard) {
  const state = problem ? PROBLEMS[problem] : checked && `checked ${date(checked).toLowerCase()}`;
  return [looks.length ? count(looks.length, 'look') : 'No clothes on it', state]
    .filter(Boolean)
    .join(', ');
}

const BoardLine = ({ board }: { board: LookBoard }) => (
  <div className="flex min-h-11 items-center gap-3">
    <p className="min-w-0 flex-1 text-sm">
      <a
        href={board.url}
        target="_blank"
        rel="noreferrer"
        className="block truncate no-underline hover:underline"
      >
        {board.name} on Pinterest
      </a>
      {!board.reading && (
        <span className="block text-[13px] text-muted-foreground">{describeBoard(board)}</span>
      )}
    </p>
    {board.reading && <Spinner label="Reading" />}
    <BoardMenu isReading={!!board.reading} />
  </div>
);

function BoardMenu({ isReading }: { isReading: boolean }) {
  const { s: state, act } = useApp();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="-mr-2" aria-label="More" title="More">
          <Icon name="more" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canDo(state, 'read') && !isReading && (
          <DropdownMenuItem
            className={MENU_ROW}
            onSelect={() => act('POST', '/api/style/board/read')}
          >
            Check now
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className={MENU_ROW}
          onSelect={() => act('DELETE', '/api/style/board', undefined, 'Unfollowed')}
        >
          Unfollow
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A way to all of them, where each can be worn. Not in the first steps, which it would leave. */
function NewestLooks({ board }: { board: LookBoard }) {
  const { onboarded } = useApp().s.settings;
  const pictures = board.looks.slice(0, PICTURES_SHOWN).map(look => (
    <span key={look.id} className="block aspect-[4/5] overflow-hidden bg-tile">
      <PinPicture look={look} />
    </span>
  ));
  const row = 'grid max-w-prose grid-cols-5 gap-1';
  return onboarded ? (
    <a href="#wardrobe-outfits" aria-label="Saved looks" className={row}>
      {pictures}
    </a>
  ) : (
    <div className={row}>{pictures}</div>
  );
}
