// Looks the person likes: single pictures, or a whole Pinterest board that is followed. A model says what they have in common and how to wear that; the pictures are not kept.
import { useState } from 'react';
import type { Look } from '../../../../shared/types.ts';
import { FileButton } from '../../components/FileButton.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Reveal } from '../../components/ui/Reveal.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { makeSmallCopy } from '../../lib/photo/index.ts';
import { useApp } from '../../lib/store.tsx';
import { able as canDo, n as count } from '../../lib/words.ts';
import { usePhotoServices } from '../you/use-photo-services.ts';
import { FollowedBoard } from './FollowedBoard.tsx';
import { TasteWords } from './TasteWords.tsx';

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
          Up to {MOST_PICTURES} at a time. {service} reads them once, Dresser doesn’t keep them.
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
