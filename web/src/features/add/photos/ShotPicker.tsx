import { Icon } from '../../../components/ui/Icon.tsx';
import { cn } from '../../../lib/cn.ts';
import {
  type QueuedGarment,
  type QueuedPhoto,
  SHOTS,
  type ShotKind,
} from '../photo-queue/index.ts';
import { ShotOutline } from './ShotOutline.tsx';
import { describePhoto, needsDecision, SHOT_WORDS } from './shot-words.ts';

export interface ShotPickerProps {
  garment?: QueuedGarment;
  selected?: ShotKind;
  onSelect: (kind: ShotKind) => void;
}

/** The four photos, small, under the one that is being taken. */
export const ShotPicker = ({ garment, selected, onSelect }: ShotPickerProps) => (
  <div className="flex gap-2" role="group" aria-label="Angles">
    {SHOTS.map(kind => (
      <ShotButton
        key={kind}
        kind={kind}
        photo={garment?.shots[kind]}
        isMissing={kind === 'label' && !!garment?.noLabel}
        isSelected={kind === selected}
        onClick={() => onSelect(kind)}
      />
    ))}
  </div>
);

interface ShotButtonProps {
  kind: ShotKind;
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

function ShotButton({ kind, photo, isMissing, isSelected, onClick }: ShotButtonProps) {
  const { name } = SHOT_WORDS[kind];
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={name + describeState(photo, isMissing)}
      onClick={onClick}
      className="group w-16 text-center text-xs text-muted-foreground aria-pressed:text-foreground"
    >
      <span className="relative mb-1 grid h-20 place-items-center overflow-hidden bg-tile group-aria-pressed:outline group-aria-pressed:outline-foreground">
        {photo?.url ? (
          <img src={photo.url} alt="" className="size-full object-cover" />
        ) : (
          <ShotOutline kind={kind} className={cn('size-12', isMissing && 'opacity-30')} />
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
