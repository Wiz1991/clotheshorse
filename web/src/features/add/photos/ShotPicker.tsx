import { Icon } from '../../../components/ui/Icon.tsx';
import { cn } from '../../../lib/cn.ts';
import {
  kindOf,
  listSlots,
  type QueuedGarment,
  type QueuedPhoto,
  SHOTS,
  type ShotSlot,
} from '../photo-queue/index.ts';
import { ShotOutline } from './ShotOutline.tsx';
import { describePhoto, nameShot, needsDecision } from './shot-words.ts';

export interface ShotPickerProps {
  garment?: QueuedGarment;
  selected?: ShotSlot;
  onSelect: (slot: ShotSlot) => void;
}

/** The four kinds, and every further photo of one, small, under the one that is being taken. */
export const ShotPicker = ({ garment, selected, onSelect }: ShotPickerProps) => (
  <div
    className="-m-1 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]"
    role="group"
    aria-label="Angles"
  >
    {SHOTS.flatMap(kind => (garment?.shots[kind] ? listSlots(garment, [kind]) : [kind])).map(
      slot => (
        <ShotButton
          key={slot}
          slot={slot}
          photo={garment?.shots[slot]}
          isMissing={slot === 'label' && !!garment?.noLabel}
          isSelected={slot === selected}
          onClick={() => onSelect(slot)}
        />
      ),
    )}
  </div>
);

interface ShotButtonProps {
  slot: ShotSlot;
  photo?: QueuedPhoto;
  /** The garment has no label. */
  isMissing: boolean;
  isSelected: boolean;
  onClick: () => void;
}

function describeState(photo: QueuedPhoto | undefined, isMissing: boolean) {
  if (!photo) {
    return isMissing ? ', none' : '';
  }
  if (needsDecision(photo)) {
    return `, ${describePhoto(photo)}`;
  }
  return photo.state === 'checking' ? ', checking' : ', done';
}

function ShotButton({ slot, photo, isMissing, isSelected, onClick }: ShotButtonProps) {
  const name = nameShot(slot);
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={name + describeState(photo, isMissing)}
      onClick={onClick}
      className="group w-16 shrink-0 text-center text-xs text-muted-foreground aria-pressed:text-foreground"
    >
      <span className="relative mb-1 grid h-20 place-items-center overflow-hidden bg-tile group-aria-pressed:outline group-aria-pressed:outline-foreground">
        {photo?.url ? (
          <img src={photo.url} alt="" className="size-full object-cover" />
        ) : (
          <ShotOutline kind={kindOf(slot)} className={cn('size-12', isMissing && 'opacity-30')} />
        )}
        {photo && photo.state !== 'checking' && <PhotoMark isBad={needsDecision(photo)} />}
      </span>
      {name}
    </button>
  );
}

const PhotoMark = ({ isBad }: { isBad: boolean }) => (
  <span
    className={cn(
      'absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-white',
      isBad ? 'text-amber-700' : 'text-green-700',
    )}
  >
    <Icon name={isBad ? 'warn' : 'ok'} size={13} />
  </span>
);
