// The looks on the board that is followed, below the saved outfits. A tap shows the same look in own clothes.
import { useMemo } from 'react';
import { countReady } from '../../../../shared/logic.ts';
import type { LookBoard, SavedLook } from '../../../../shared/types.ts';
import { PinPicture } from '../../components/PinPicture.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { useApp } from '../../lib/store.tsx';

interface BoardLooksProps {
  board: LookBoard;
  openId: string;
  onOpen: (id: string) => void;
}

export function BoardLooks({ board, openId, onOpen }: BoardLooksProps) {
  const { s: state } = useApp();
  const { items, settings, now } = state;
  const ready = useMemo(
    () => countReady(board.looks, { items, settings, now }),
    [board.looks, items, settings, now],
  );
  const describe = ({ id }: SavedLook) => {
    const { have, of } = ready.get(id)!;
    return have === of ? 'All ready' : `${have} of ${of} ready`;
  };
  return (
    <section aria-label="Looks from Pinterest">
      <SectionHeading title="From Pinterest" note={board.name} />
      <MovingList className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
        {board.looks.map(look => (
          <li key={look.id}>
            <button
              type="button"
              aria-pressed={look.id === openId}
              onClick={() => onOpen(look.id)}
              className="group block w-full press-picture text-left"
            >
              <span className="mb-2 block aspect-[4/5] overflow-hidden bg-tile outline-offset-2 outline-foreground group-aria-pressed:outline-2">
                <PinPicture look={look} />
              </span>
              <span className="block text-[13px] text-muted-foreground">{describe(look)}</span>
            </button>
          </li>
        ))}
      </MovingList>
    </section>
  );
}
