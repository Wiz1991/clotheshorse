// Looks the person likes: single pictures, or a whole Pinterest board that is followed. A model says what they have in common and how to wear that; the pictures are not kept.
import { useState } from 'react';
import type { Look } from '../../../../shared/types.ts';
import { type LookBoard } from '../../../../shared/types.ts';
import { FileButton } from '../../components/FileButton.tsx';
import { PinPicture } from '../../components/PinPicture.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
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
import { Reveal } from '../../components/ui/Reveal.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { makeSmallCopy } from '../../lib/photo/index.ts';
import { useApp } from '../../lib/store.tsx';
import { able as canDo, n as count, date } from '../../lib/words.ts';
import { MENU_ROW } from '../planning/control-classes.ts';
import { usePhotoServices } from '../you/use-photo-services.ts';

/** What pictures of looks have in common, and how to wear that. */
const TasteWords = ({ words, onYou }: { words: string; onYou: string[] }) => (
  <>
    <p className="max-w-prose text-sm">{words}</p>
    {onYou.length > 0 && (
      <ul className="mt-3 grid gap-2 text-sm">
        {onYou.map(tip => (
          <li key={tip} className="flex items-start gap-2">
            <Icon name="ok" size={16} />
            {tip}
          </li>
        ))}
      </ul>
    )}
  </>
);

// The Pinterest board somebody follows. What they save there becomes part of their taste.

const PICTURES_SHOWN = 5;
const PROBLEMS = { gone: 'Not public any more', away: 'Could not be read' };

function FollowedBoard() {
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

const MOST_PICTURES = 9;

function useReadLooks() {
  const { act, say } = useApp();
  const [isReading, setIsReading] = useState(false);
  const read = async (files: File[]) => {
    setIsReading(true);
    try {
      const form = new FormData();
      for (const file of files.slice(0, MOST_PICTURES)) {
        form.append('file', await makeSmallCopy(file), 'look.jpg');
      }
      await act('POST', '/api/style/liked', form, 'Added');
    } catch (error) {
      say((error as Error).message, { bad: true });
    }
    setIsReading(false);
  };
  return { isReading, read };
}

export function LikedLooks() {
  const { s: state } = useApp();
  const { isReading, read } = useReadLooks();
  const canRead = canDo(state, 'read');
  const service = usePhotoServices(canRead)?.read;
  const { liked } = state.settings.look;
  const { board } = state;
  if (!canRead && !liked && !board) {
    return null;
  }
  return (
    <section aria-label="Looks you like">
      <SectionHeading title="Looks you like">
        {isReading && <Spinner label="Reading" />}
        {!isReading && canRead && (
          <FileButton
            variant="outline"
            size="sm"
            isMultiple
            onFiles={read}
            label="Add pictures of looks you like"
          >
            <Icon name="plus" size={16} />
            Pictures
          </FileButton>
        )}
      </SectionHeading>
      {liked && <LikedStyle liked={liked} />}
      {canRead && service && (
        <p className="mt-1 text-[13px] text-muted-foreground">
          Up to {MOST_PICTURES} at a time. {service} reads them once, Komoda doesn’t keep them.
        </p>
      )}
      {(board || canRead) && (
        <Reveal className="mt-5">
          <FollowedBoard />
        </Reveal>
      )}
    </section>
  );
}

/** What the pictures have in common, and how to wear that. */
function LikedStyle({ liked }: { liked: NonNullable<Look['liked']> }) {
  const { act } = useApp();
  return (
    <>
      <TasteWords {...liked} />
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-[13px] text-muted-foreground">
          From {count(liked.pictures, 'picture')}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="font-normal text-muted-foreground"
          onClick={() => act('DELETE', '/api/style/liked', undefined, 'Deleted')}
        >
          Delete
        </Button>
      </div>
    </>
  );
}
